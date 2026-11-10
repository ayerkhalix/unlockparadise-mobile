import {
  ScrollView,
  Text,
  View,
  Pressable,
  Linking,
  Switch,
} from "react-native";
import { Image } from "expo-image";
import { useState } from "react";
import { router } from "expo-router";
import { Action } from "@/components/action";
import { useAppTheme, spacing, typography } from "@/theme";

export function ProfileFoundation() {
  const { colors, scheme, preference, setPreference } = useAppTheme();
  const [emailError, setEmailError] = useState(false);
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        padding: spacing.page,
        gap: spacing.lg,
        paddingBottom: spacing.xxl,
      }}
    >
      <Image
        source={require("../../../assets/brand/mark.png")}
        style={{ width: 56, height: 56 }}
        contentFit="contain"
        accessibilityLabel="Unlock Paradise"
      />
      <Text
        accessibilityRole="header"
        style={{ ...typography.title, color: colors.text }}
      >
        Make it your own.
      </Text>
      <Text style={{ ...typography.body, color: colors.muted }}>
        Your traveler profile and membership will appear here when sign-in is
        available. For now, make yourself at home on the map.
      </Text>
      <Action label="View map" onPress={() => router.navigate("/")} />
      <View
        style={{
          gap: spacing.md,
          borderTopWidth: 1,
          borderTopColor: colors.line,
          paddingTop: spacing.lg,
        }}
      >
        <Text
          accessibilityRole="header"
          style={{ ...typography.section, color: colors.text }}
        >
          Appearance
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.md,
          }}
        >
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
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: preference === "system" }}
          onPress={() => setPreference("system")}
          style={({ pressed }) => ({
            minHeight: 48,
            justifyContent: "center",
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text style={{ ...typography.label, color: colors.accent }}>
            {preference === "system"
              ? "Following your device appearance"
              : "Use device appearance"}
          </Text>
        </Pressable>
      </View>
      <View
        style={{
          gap: spacing.sm,
          borderTopWidth: 1,
          borderTopColor: colors.line,
          paddingTop: spacing.lg,
        }}
      >
        <Text
          accessibilityRole="header"
          style={{ ...typography.section, color: colors.text }}
        >
          We’re here to help
        </Text>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Email support at Unlock Paradise"
          onPress={() => {
            setEmailError(false);
            void Linking.openURL("mailto:support@unlockparadise.ph").catch(() =>
              setEmailError(true),
            );
          }}
          style={({ pressed }) => ({
            minHeight: 48,
            justifyContent: "center",
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text selectable style={{ ...typography.body, color: colors.accent }}>
            support@unlockparadise.ph
          </Text>
        </Pressable>
        {emailError && (
          <Text
            accessibilityRole="alert"
            style={{ ...typography.body, color: colors.danger }}
          >
            No email app could open. Copy the address above to contact us.
          </Text>
        )}
        <Text style={{ ...typography.caption, color: colors.muted }}>
          Account preview · Explore and appearance are available now.
        </Text>
      </View>
    </ScrollView>
  );
}
