import { onlineManager, useQueryClient } from "@tanstack/react-query";
import type { DevicePushToken, NotificationResponse } from "expo-notifications";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import { useAccount } from "@/lib/query/provider";
import { pushInboxKey, pushSettingsKey } from "@/lib/api/push";
import { pushAvailable, pushModule, refreshDevicePush } from "./device-push";
import { useOpenInboxItem } from "./inbox-queries";
import { NotificationPermissionPrompt } from "./notification-permission-prompt";
import { openNotification } from "./open-notification";
import { readPushIntent } from "./push-intent";

export function PushIntegration({ promptReady }: { promptReady: boolean }) {
  const { verifiedOwner, identity, restoring, checking, reconnecting } =
    useAccount();
  const client = useQueryClient();
  const [response, setResponse] = useState<NotificationResponse | null>(null);
  const handled = useRef<string>(undefined);
  const markOpened = useOpenInboxItem();
  const sync = useCallback(
    (token?: DevicePushToken) => {
      if (verifiedOwner && onlineManager.isOnline())
        void refreshDevicePush(verifiedOwner, token)
          .then(() =>
            client.invalidateQueries({
              queryKey: pushSettingsKey(verifiedOwner),
            }),
          )
          .catch(() => {});
    },
    [client, verifiedOwner],
  );
  const refreshInbox = useEffectEvent((data: unknown) => {
    const intent = readPushIntent(data);
    if (intent && intent.owner === verifiedOwner)
      void client.invalidateQueries({ queryKey: pushInboxKey(verifiedOwner) });
  });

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
        const received = notifications.addNotificationReceivedListener(
          (entry) => refreshInbox(entry.request.content.data),
        );
        dispose = () => {
          subscription.remove();
          received.remove();
        };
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
    let closed = false;
    let dispose: (() => void) | undefined;
    sync();
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") sync();
    });
    const connected = onlineManager.subscribe((online) => {
      if (online && AppState.currentState === "active") sync();
    });
    void pushModule()
      .then((notifications) => {
        if (closed) return;
        const subscription = notifications.addPushTokenListener(sync);
        dispose = () => subscription.remove();
      })
      .catch(() => {});
    return () => {
      closed = true;
      appState.remove();
      connected();
      dispose?.();
    };
  }, [sync, verifiedOwner]);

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
    void markOpened(verifiedOwner, intent.delivery_id).catch(() => {});
    openNotification(intent, request.identifier);
  }, [
    checking,
    identity,
    markOpened,
    reconnecting,
    response,
    restoring,
    verifiedOwner,
  ]);

  return (
    <NotificationPermissionPrompt
      ready={promptReady && !!verifiedOwner}
      onComplete={sync}
    />
  );
}
