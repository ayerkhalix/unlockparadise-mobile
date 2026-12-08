import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  AppState,
  Linking,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { StatusPanel } from "@/components/status-panel";
import {
  changePushSettings,
  getPushSettings,
  pushSettingsKey,
  type PushChange,
  type LeadMinutes,
} from "@/lib/api/push";
import {
  getTrip,
  tripIdSchema,
  tripKey,
  type Trip,
  type TripStop,
} from "@/lib/api/trips";
import { api, useAccount } from "@/lib/query/provider";
import { clockLabel } from "@/features/trips/model";
import { radius, spacing, useAppTheme } from "@/theme";
import {
  devicePushPermission,
  enableDevicePush,
  pushAvailable,
} from "./device-push";

const leadTimes: { label: string; value: LeadMinutes | null }[] = [
  { label: "Off", value: null },
  { label: "30 min", value: 30 },
  { label: "1 hour", value: 60 },
  { label: "3 hours", value: 180 },
];

function ReminderSwitch({
  title,
  detail,
  value,
  disabled,
  onChange,
}: {
  title: string;
  detail: string;
  value: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  const { colors, typography } = useAppTheme();
  return (
    <View
      style={{
        padding: spacing.md,
        minHeight: 68,
        gap: spacing.md,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: radius.control,
      }}
    >
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text style={{ ...typography.labelStrong, color: colors.text }}>
          {title}
        </Text>
        <Text style={{ ...typography.caption, color: colors.muted }}>
          {detail}
        </Text>
      </View>
      <Switch
        accessibilityLabel={title}
        disabled={disabled}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.line, true: colors.accent }}
      />
    </View>
  );
}

function useNotificationSettings(owner: string, tripId?: string) {
  const client = useQueryClient();
  const settings = useQuery({
    queryKey: pushSettingsKey(owner, tripId),
    queryFn: ({ signal }) => getPushSettings(owner, tripId, signal),
    retry: false,
  });
  const [permission, setPermission] =
    useState<Awaited<ReturnType<typeof devicePushPermission>>>();
  useEffect(() => {
    let live = true;
    const refresh = () =>
      void devicePushPermission(owner)
        .then((state) => {
          if (live) setPermission(state);
        })
        .catch(() => {});
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      live = false;
      subscription.remove();
    };
  }, [owner]);

  const edit = useMutation({
    mutationFn: async ({
      change,
      enroll,
    }: {
      change: PushChange;
      enroll?: boolean;
    }) => {
      if (enroll) {
        await enableDevicePush(owner);
        setPermission("allowed");
      }
      return changePushSettings(owner, change);
    },
    onSuccess: (data) => {
      client.setQueryData(pushSettingsKey(owner, tripId), data);
      client.setQueryData(pushSettingsKey(owner), { ...data, trip: null });
    },
    onError: () =>
      void devicePushPermission(owner)
        .then(setPermission)
        .catch(() => {}),
  });
  return { settings, edit, permission };
}

export function NotificationSettings() {
  const { trip } = useLocalSearchParams<{ trip?: string }>();
  const { verifiedOwner, premium } = useAccount();
  const id = tripIdSchema.safeParse(trip).data;
  if (!verifiedOwner || (id && !premium))
    return <StatusPanel title="Sign in to manage notifications" />;
  return (
    <Preferences
      key={`${verifiedOwner}:${id ?? "account"}`}
      owner={verifiedOwner}
      tripId={id}
      premium={premium}
    />
  );
}

function Preferences({
  owner,
  tripId,
  premium,
}: {
  owner: string;
  tripId?: string;
  premium: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  const { settings, edit, permission } = useNotificationSettings(owner, tripId);
  const trip = useQuery({
    queryKey: tripKey(owner, tripId ?? ""),
    queryFn: ({ signal }) => getTrip(api, owner, tripId!, signal),
    enabled: Boolean(tripId),
  });
  const data = settings.data;
  const ready = pushAvailable && !!data?.delivery_ready;
  const toggle = (field: "trip_reminders" | "inspiration", value: boolean) =>
    edit.mutate({
      change: { action: "preferences", [field]: value },
      enroll: value,
    });
  const changeTrip = (
    values: Omit<Extract<PushChange, { action: "trip" }>, "action" | "trip_id">,
  ) => {
    if (tripId)
      edit.mutate({
        change: { action: "trip", trip_id: tripId, ...values },
        enroll: values.enabled === true,
      });
  };

  const parentTitle = tripId ? "Trip reminders" : "Notifications";
  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.page,
        paddingBottom: bottom + spacing.page,
        alignSelf: "center",
        width: "100%",
        maxWidth: 620,
        gap: spacing.md,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="display">
        {parentTitle}
      </EditorialTitle>
      {(!pushAvailable || (data && !data.delivery_ready)) && (
        <StatusPanel
          inset={false}
          title="Push setup pending"
          message="This build needs notification delivery configured to send alerts to your phone."
        />
      )}
      {settings.isPending && !settings.isPaused && (
        <StatusPanel inset={false} loading title="Loading preferences" />
      )}
      {settings.isError && (
        <StatusPanel
          inset={false}
          title="Couldn’t load preferences"
          onRetry={() => void settings.refetch()}
        />
      )}
      {settings.isPaused && (
        <Text style={{ ...typography.body, color: colors.muted }}>
          Connect to manage notifications.
        </Text>
      )}
      {ready && permission === "blocked" && (
        <Action
          label="Open phone notification settings"
          variant="secondary"
          trailingIcon="external"
          onPress={() => void Linking.openSettings()}
        />
      )}
      {edit.isError && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ ...typography.label, color: colors.danger }}
        >
          {edit.error.message}
        </Text>
      )}
      {data && !tripId && (
        <>
          {premium && (
            <ReminderSwitch
              title="Trip reminders"
              detail="Countdowns, daily schedules, and updates for trips with reminders on."
              value={data.trip_reminders}
              disabled={edit.isPending || (!ready && !data.trip_reminders)}
              onChange={(value) => toggle("trip_reminders", value)}
            />
          )}
          <ReminderSwitch
            title="Travel inspiration"
            detail="I’d like occasional Palawan ideas and offers by push notification. Up to three a week."
            value={data.inspiration}
            disabled={edit.isPending || (!ready && !data.inspiration)}
            onChange={(value) => toggle("inspiration", value)}
          />
          {ready &&
            permission === "ask" &&
            (data.inspiration || data.trip_reminders) && (
              <Action
                label="Enable on this phone"
                onPress={() =>
                  toggle(
                    data.inspiration ? "inspiration" : "trip_reminders",
                    true,
                  )
                }
              />
            )}
        </>
      )}
      {data?.trip && trip.data && (
        <>
          <Text style={{ ...typography.body, color: colors.muted }}>
            {trip.data.title}
          </Text>
          <ReminderSwitch
            title="Remind me about this trip"
            detail="Get a countdown and a morning reminder for each day with stops."
            value={data.trip.enabled && data.trip_reminders}
            disabled={
              edit.isPending ||
              (!trip.data.start_date && !data.trip.enabled) ||
              (!ready && !data.trip.enabled)
            }
            onChange={(enabled) => changeTrip({ enabled })}
          />
          {!trip.data.start_date && (
            <Action
              label="Add trip dates"
              variant="secondary"
              trailingIcon="trips"
              onPress={() =>
                router.push({
                  pathname: "/trip-form",
                  params: { id: trip.data.id },
                })
              }
            />
          )}
          {data.trip.enabled && data.trip_reminders && (
            <>
              <ReminderSwitch
                title="Pre-trip checklist"
                detail="A quick packing and route reminder the evening before."
                value={data.trip.checklist}
                disabled={edit.isPending}
                onChange={(checklist) => changeTrip({ checklist })}
              />
              <View style={{ gap: spacing.sm }}>
                <EditorialTitle size="section">Trip Mode</EditorialTitle>
                <Text style={{ ...typography.body, color: colors.muted }}>
                  Alert me before each timed stop
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    gap: spacing.xs,
                  }}
                >
                  {leadTimes.map(({ label, value }) => (
                    <Action
                      key={label}
                      label={label}
                      variant={
                        value === data.trip?.lead_minutes
                          ? "primary"
                          : "secondary"
                      }
                      disabled={edit.isPending}
                      onPress={() => changeTrip({ lead_minutes: value })}
                    />
                  ))}
                </View>
              </View>
              <TripNow
                trip={trip.data}
                activeId={data.trip.active_stop_id}
                finishedId={data.trip.finished_stop_id}
                snoozedUntil={data.trip.snoozed_until}
                disabled={edit.isPending}
                onStop={(active_stop_id) =>
                  changeTrip(
                    active_stop_id ? { active_stop_id } : { finish_stop: true },
                  )
                }
                onSnooze={() => changeTrip({ snooze: true })}
              />
            </>
          )}
        </>
      )}
      {tripId && trip.isError && (
        <StatusPanel
          inset={false}
          title="Couldn’t load this trip"
          onRetry={() => void trip.refetch()}
        />
      )}
    </ScrollView>
  );
}

function TripNow({
  trip,
  activeId,
  finishedId,
  snoozedUntil,
  disabled,
  onStop,
  onSnooze,
}: {
  trip: Trip;
  activeId: string | null;
  finishedId: string | null;
  snoozedUntil: string | null;
  disabled: boolean;
  onStop: (id: string | null) => void;
  onSnooze: () => void;
}) {
  const { colors, typography } = useAppTheme();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  if (!trip.start_date) return null;
  const start = Date.parse(trip.start_date + "T00:00:00+08:00");
  const dayNumber = Math.floor((now - start) / 86_400_000) + 1;
  const day = trip.itinerary_days.find(
    (entry) => entry.day_number === dayNumber,
  );
  if (!day) return null;
  const midnight = start + (dayNumber - 1) * 86_400_000;
  const stamp = (time: string) =>
    midnight +
    (Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))) * 60_000;
  const remaining = trip.items
    .filter(
      (stop): stop is TripStop & { start_time: string; end_time: string } =>
        stop.day_id === day.id &&
        !!stop.start_time &&
        !!stop.end_time &&
        stamp(stop.end_time) > now,
    )
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  const active = remaining.find((stop) => stop.id === activeId);
  const finished = remaining.findIndex((stop) => stop.id === finishedId);
  const next = active ?? remaining[finished + 1];
  if (!next) return null;

  const minutes = Math.max(
    0,
    Math.ceil((stamp(active ? next.end_time : next.start_time) - now) / 60_000),
  );
  const timing = active
    ? `${minutes} min left · ends ${clockLabel(next.end_time)}`
    : minutes
      ? `In ${minutes} min · ${clockLabel(next.start_time)}`
      : `Scheduled for ${clockLabel(next.start_time)}`;
  const snoozed = !!snoozedUntil && Date.parse(snoozedUntil) > now;
  return (
    <View
      style={{
        borderRadius: radius.card,
        backgroundColor: colors.raised,
        padding: spacing.md,
        gap: spacing.sm,
      }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}
      >
        <Icon name="clock" color={colors.accent} size={18} />
        <Text style={{ ...typography.captionStrong, color: colors.accent }}>
          {active ? "Current stop" : "Up next"}
        </Text>
      </View>
      <EditorialTitle size="card">
        {next.place?.title ?? "Scheduled stop"}
      </EditorialTitle>
      <Text style={{ ...typography.body, color: colors.muted }}>{timing}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        <Action
          label={active ? "Finish stop" : "Start stop"}
          disabled={disabled}
          onPress={() => onStop(active ? null : next.id)}
        />
        <Action
          label={snoozed ? "Alerts snoozed" : "Snooze 15 min"}
          variant="secondary"
          disabled={disabled || snoozed}
          onPress={onSnooze}
        />
      </View>
    </View>
  );
}
