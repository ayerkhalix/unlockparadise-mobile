import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState } from "react";
import { useRouter } from "expo-router";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { AccountPanel } from "./account-panel";
import { Action } from "@/components/action";
import { useAccount } from "@/lib/query/provider";
import { useAppTheme, spacing, radius } from "@/theme";
import { hasMapToken, NativeMap } from "@/features/map/native-mapbox";

export function ProfileSettings() {
  const router = useRouter();
  const { colors, scheme, preference, setPreference, typography } =
    useAppTheme();
  const insets = useSafeAreaInsets();
  const { identity, verifiedOwner } = useAccount();
  const [emailError, setEmailError] = useState(false);
  const [telemetryOff, setTelemetryOff] = useState(false);
  const group = { backgroundColor: colors.surface, borderRadius: radius.card };
  const row = {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  } as const;
  const heading = { ...typography.label, color: colors.muted };
  const separator = {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
    marginHorizontal: spacing.md,
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{
        padding: spacing.page,
        paddingTop: insets.top + spacing.page,
        gap: spacing.lg,
        paddingBottom: spacing.page + insets.bottom,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="display">
        Settings
      </EditorialTitle>
      <AccountPanel key={identity?.id ?? "guest"} />
      <View style={{ gap: spacing.sm }}>
        {verifiedOwner && (
          <>
            <Action
              label="Account settings"
              variant="secondary"
              align="leading"
              trailingIcon="chevron"
              onPress={() => router.push("/account-settings")}
            />
            <Action
              label="Notifications"
              variant="secondary"
              align="leading"
              trailingIcon="chevron"
              onPress={() => router.push("/notifications")}
            />
            <Action
              label="Traveler Identity quiz"
              variant="secondary"
              align="leading"
              trailingIcon="chevron"
              onPress={() => router.push("/traveler-discovery")}
            />
            <Action
              label="Traveler preferences"
              variant="secondary"
              align="leading"
              trailingIcon="chevron"
              onPress={() => router.push("/traveler-preferences")}
            />
          </>
        )}
        {verifiedOwner && (
          <Action
            label="Membership details"
            variant="secondary"
            align="leading"
            trailingIcon="chevron"
            onPress={() => router.push("/membership-details")}
          />
        )}
      </View>
      <View style={{ gap: spacing.sm }}>
        <Text accessibilityRole="header" style={heading}>
          Appearance
        </Text>
        <View style={group}>
          <View style={row}>
            <Text style={{ ...typography.body, color: colors.text, flex: 1 }}>
              Dark appearance
            </Text>
            <Switch
              accessibilityLabel="Dark appearance"
              value={scheme === "dark"}
              onValueChange={(dark) => setPreference(dark ? "dark" : "light")}
              trackColor={{ false: colors.line, true: colors.accent }}
              testID="appearance-toggle"
            />
          </View>
          <View style={separator} />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: preference === "system" }}
            onPress={() => setPreference("system")}
            style={({ pressed }) => [row, { opacity: pressed ? 0.65 : 1 }]}
          >
            <Text style={{ ...typography.body, color: colors.text, flex: 1 }}>
              Use device appearance
            </Text>
            {preference === "system" && (
              <Icon name="check" size={18} color={colors.accent} />
            )}
          </Pressable>
        </View>
      </View>
      {NativeMap && hasMapToken && (
        <View style={{ gap: spacing.sm }}>
          <Text accessibilityRole="header" style={heading}>
            Map privacy
          </Text>
          <Action
            label={
              telemetryOff
                ? "Mapbox telemetry is off"
                : "Opt out of Mapbox telemetry"
            }
            variant="secondary"
            align="leading"
            disabled={telemetryOff}
            onPress={() => {
              NativeMap?.setTelemetryEnabled(false);
              setTelemetryOff(true);
            }}
          />
        </View>
      )}
      <View style={{ gap: spacing.sm }}>
        <Text accessibilityRole="header" style={heading}>
          Support
        </Text>
        <View style={group}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/help")}
            style={({ pressed }) => [row, { opacity: pressed ? 0.65 : 1 }]}
          >
            <Text style={{ ...typography.body, color: colors.text, flex: 1 }}>
              Help
            </Text>
            <Icon name="chevron" size={16} color={colors.muted} />
          </Pressable>
          <View style={separator} />
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Email support at Unlock Paradise"
            onPress={() => {
              setEmailError(false);
              void Linking.openURL("mailto:support@unlockparadise.ph").catch(
                () => setEmailError(true),
              );
            }}
            style={({ pressed }) => [row, { opacity: pressed ? 0.65 : 1 }]}
          >
            <Text
              selectable
              style={{ ...typography.body, color: colors.accent, flex: 1 }}
            >
              support@unlockparadise.ph
            </Text>
          </Pressable>
        </View>
        {emailError && (
          <Text
            accessibilityRole="alert"
            style={{ ...typography.body, color: colors.danger }}
          >
            No email app could open. Copy the address above to contact us.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}
