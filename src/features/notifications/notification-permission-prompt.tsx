import { useContext, useEffect, useRef, useState } from "react";
import { AppState, Switch, Text, View } from "react-native";
import { Action } from "@/components/action";
import { BrandedWindow, WindowDismiss } from "@/components/branded-window";
import { spacing, useAppTheme } from "@/theme";
import {
  canOfferNotificationPermission,
  finishNotificationSetup,
} from "./device-push";

function PermissionChoices({
  onAllow,
}: {
  onAllow: (offers: boolean) => void;
}) {
  const { colors, typography } = useAppTheme();
  const [offers, setOffers] = useState(true);
  const dismiss = useContext(WindowDismiss);
  return (
    <>
      <Text style={{ ...typography.body, color: colors.muted }}>
        Get trip reminders and choose whether to receive occasional Palawan
        offers.
      </Text>
      <View
        style={{
          flexDirection: "row",
          gap: spacing.md,
          alignItems: "center",
          paddingVertical: spacing.sm,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ ...typography.labelStrong, color: colors.text }}>
            Palawan offers
          </Text>
          <Text style={{ ...typography.caption, color: colors.muted }}>
            Up to three a week
          </Text>
        </View>
        <Switch
          accessibilityLabel="Palawan offers"
          value={offers}
          onValueChange={setOffers}
          trackColor={{ false: colors.line, true: colors.accent }}
        />
      </View>
      <Action
        label={offers ? "Allow alerts and offers" : "Allow alerts"}
        nativeTouch
        onPress={() => {
          onAllow(offers);
          dismiss();
        }}
      />
      <Action
        label="Not now"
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
  const chosenOffers = useRef<boolean>(undefined);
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

  function decide(offers?: boolean) {
    if (decided.current) return;
    decided.current = true;
    setShown(false);
    void finishNotificationSetup(offers)
      .then(onComplete)
      .catch(() => {});
  }

  if (!ready || !shown) return null;
  return (
    <BrandedWindow
      title="Get notifications"
      icon="bell"
      onClose={() => decide(chosenOffers.current)}
    >
      <PermissionChoices
        onAllow={(offers) => {
          chosenOffers.current = offers;
        }}
      />
    </BrandedWindow>
  );
}
