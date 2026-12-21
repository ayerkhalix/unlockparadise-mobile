import { useContext, useEffect, useRef, useState } from "react";
import { AppState, Text } from "react-native";
import { Action } from "@/components/action";
import { BrandedWindow, WindowDismiss } from "@/components/branded-window";
import { AppThemeSurface, spacing, useAppTheme } from "@/theme";
import {
  canOfferNotificationPermission,
  finishNotificationSetup,
} from "./device-push";

function PermissionChoices({ onAllow }: { onAllow: () => void }) {
  const { colors, typography } = useAppTheme();
  const dismiss = useContext(WindowDismiss);
  return (
    <>
      <Text
        style={{
          ...typography.body,
          color: colors.muted,
          paddingHorizontal: spacing.xs,
          marginTop: spacing.xs,
          marginBottom: spacing.page,
        }}
      >
        Be notified on hidden gem discoveries and planned itineraries.
      </Text>
      <Action
        label="Enable notifications"
        nativeTouch
        onPress={() => {
          onAllow();
          dismiss();
        }}
      />
      <Action
        label="Maybe later"
        variant="quiet"
        nativeTouch
        onPress={() => dismiss()}
      />
    </>
  );
}

export function NotificationPermissionPrompt({
  ready,
  onComplete,
}: {
  ready: boolean;
  onComplete: () => void;
}) {
  const [shown, setShown] = useState(false);
  const decided = useRef(false);
  const enable = useRef(false);
  useEffect(() => {
    if (!ready || decided.current) return;
    let active = true;
    const check = () => {
      if (AppState.currentState !== "active" || decided.current) return;
      void canOfferNotificationPermission()
        .then((show) => {
          if (
            active &&
            show &&
            !decided.current &&
            AppState.currentState === "active"
          )
            setShown(true);
        })
        .catch(() => {});
    };
    const timer = setTimeout(check, 350);
    const state = AppState.addEventListener("change", check);
    return () => {
      active = false;
      clearTimeout(timer);
      state.remove();
    };
  }, [ready]);

  function decide() {
    if (decided.current) return;
    decided.current = true;
    setShown(false);
    void finishNotificationSetup(enable.current ? true : undefined)
      .then(onComplete)
      .catch(() => {});
  }

  if (!ready || !shown) return null;
  return (
    <AppThemeSurface scheme="light">
      <BrandedWindow title="Stay in the loop" icon="bell" onClose={decide}>
        <PermissionChoices
          onAllow={() => {
            enable.current = true;
          }}
        />
      </BrandedWindow>
    </AppThemeSurface>
  );
}
