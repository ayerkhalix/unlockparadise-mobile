import { router } from "expo-router";
import type { NotificationResponse } from "expo-notifications";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useAccount } from "@/lib/query/provider";
import { changePushSettings } from "@/lib/api/push";
import { pushAvailable, pushModule, refreshDevicePush } from "./device-push";
import { readPushIntent } from "./push-intent";

export function PushIntegration() {
  const { verifiedOwner, identity, restoring, checking, reconnecting } =
    useAccount();
  const [response, setResponse] = useState<NotificationResponse | null>(null);
  const handled = useRef<string>(undefined);

  useEffect(() => {
    if (!pushAvailable) return;
    let closed = false;
    let dispose: (() => void) | undefined;
    void pushModule()
      .then(async (notifications) => {
        if (closed) return;
        notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
          }),
        });
        const subscription =
          notifications.addNotificationResponseReceivedListener(setResponse);
        dispose = () => subscription.remove();
        const last = await notifications.getLastNotificationResponseAsync();
        if (!closed && last) setResponse((current) => current ?? last);
      })
      .catch(() => {});
    return () => {
      closed = true;
      dispose?.();
    };
  }, []);

  useEffect(() => {
    if (!pushAvailable || !verifiedOwner) return;
    const owner = verifiedOwner;
    let closed = false;
    let dispose: (() => void) | undefined;
    const sync = () => void refreshDevicePush(owner).catch(() => {});
    sync();
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") sync();
    });
    void pushModule()
      .then((notifications) => {
        if (closed) return;
        const subscription = notifications.addPushTokenListener((token) => {
          void refreshDevicePush(owner, token).catch(() => {});
        });
        dispose = () => subscription.remove();
      })
      .catch(() => {});
    return () => {
      closed = true;
      appState.remove();
      dispose?.();
    };
  }, [verifiedOwner]);

  useEffect(() => {
    if (
      !response ||
      restoring ||
      (!!identity && (checking || reconnecting) && !verifiedOwner)
    )
      return;
    const request = response.notification.request;
    if (handled.current === request.identifier) return;
    handled.current = request.identifier;
    const intent = readPushIntent(request.content.data);
    void pushModule()
      .then((module) => module.clearLastNotificationResponseAsync())
      .catch(() => {});
    if (!verifiedOwner || intent?.owner !== verifiedOwner) return;
    void changePushSettings(verifiedOwner, {
      action: "open",
      delivery_id: intent.delivery_id,
    }).catch(() => {});
    if (intent.type === "trip") {
      router.push({
        pathname: "/trip/[id]",
        params: {
          id: intent.trip_id,
          day: intent.day_id,
          stop: intent.stop_id,
        },
      });
    } else if (intent.type === "bucketlist") {
      router.navigate("/saved");
    } else {
      router.navigate({
        pathname: "/destinations",
        params: {
          push: response.notification.request.identifier,
          area: intent.area,
          category: intent.category,
        },
      });
    }
  }, [checking, identity, reconnecting, response, restoring, verifiedOwner]);

  return null;
}
