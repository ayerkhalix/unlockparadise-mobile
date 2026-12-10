import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppState, Linking } from "react-native";
import { useAppDialog } from "@/components/app-dialog";
import {
  changePushSettings,
  getPushSettings,
  pushSettingsKey,
} from "@/lib/api/push";
import type { Trip } from "@/lib/api/trips";
import storage from "@/lib/startup/settings-storage";
import {
  devicePushPermission,
  enableDevicePush,
  pushModule,
  skippedNotificationSetup,
} from "./device-push";

const palawanDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const offered = new Set<string>();

export function useTripReminderOffer(
  owner: string,
  trip: Trip,
  enabled: boolean,
) {
  const showDialog = useAppDialog();
  const client = useQueryClient();
  const key = `upd.trip-reminder-offer.${owner}.${trip.id}`;
  const settingsKey = pushSettingsKey(owner, trip.id);
  const preference = useQuery({
    queryKey: ["account", owner, "trip-reminder-offer", trip.id, trip.end_date],
    enabled: enabled && Boolean(trip.start_date && trip.end_date),
    retry: false,
    queryFn: async ({ signal }) => {
      const today = palawanDate.format(new Date());
      if (
        !trip.end_date ||
        trip.end_date < today ||
        offered.has(key) ||
        (await storage.getItem(key)) ||
        !(await skippedNotificationSetup())
      )
        return null;
      const permission = await devicePushPermission(owner);
      if (permission === "unavailable" || permission === "allowed") return null;
      const settings = await getPushSettings(owner, trip.id, signal);
      return settings.delivery_ready ? { permission } : null;
    },
  });

  async function enroll() {
    try {
      await enableDevicePush(owner);
      const settings = await getPushSettings(owner, trip.id);
      if (!settings.trip_reminders)
        await changePushSettings(owner, {
          action: "preferences",
          trip_reminders: true,
        });
      const updated = await changePushSettings(owner, {
        action: "trip",
        trip_id: trip.id,
        enabled: true,
      });
      client.setQueryData(settingsKey, updated);
      void client.invalidateQueries({ queryKey: pushSettingsKey(owner) });
    } catch {
      showDialog(
        "Trip reminders are off",
        "You can enable them in Notifications.",
      );
    }
  }

  async function openSettings() {
    let leftApp = false;
    const unsubscribe = () => {
      clearTimeout(timeout);
      subscription.remove();
    };
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        leftApp = true;
      } else if (leftApp) {
        unsubscribe();
        void pushModule()
          .then(async (notifications) => {
            const permission = await notifications.getPermissionsAsync();
            if (
              permission.granted ||
              permission.ios?.status ===
                notifications.IosAuthorizationStatus.PROVISIONAL
            )
              await enroll();
          })
          .catch(() => {});
      }
    });
    const timeout = setTimeout(unsubscribe, 120_000);
    try {
      await Linking.openSettings();
    } catch {
      unsubscribe();
      showDialog(
        "Open notification settings",
        "Allow notifications for Unlock Paradise in your phone settings.",
      );
    }
  }

  async function offer() {
    if (!preference.data || offered.has(key)) return;
    offered.add(key);
    await storage.setItem(key, "shown").catch(() => {});
    const blocked = preference.data.permission === "blocked";
    showDialog(
      "Want a reminder for this trip?",
      blocked
        ? "Allow Unlock Paradise notifications in your phone settings."
        : `Get reminders for ${trip.title}.`,
      [
        { text: "Not now", style: "cancel" },
        {
          text: blocked ? "Open settings" : "Remind me",
          onPress: () => {
            if (blocked) void openSettings();
            else void enroll();
          },
        },
      ],
      true,
    );
  }

  return {
    available: enabled && Boolean(preference.data) && !offered.has(key),
    offer,
  };
}
