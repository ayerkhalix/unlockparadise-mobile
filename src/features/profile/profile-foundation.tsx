import {
  ScrollView,
  Text,
  View,
  Pressable,
  Linking,
  Switch,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState } from "react";
import { router } from "expo-router";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { useAppTheme, spacing, typography, radius } from "@/theme";

export function ProfileFoundation() {
  const { colors, scheme, preference, setPreference } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [emailError, setEmailError] = useState(false);
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{
        padding: spacing.page,
        paddingTop: insets.top + spacing.page,
        gap: spacing.lg,
        paddingBottom: spacing.xxl,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="display">
        Profile
      </EditorialTitle>
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          padding: spacing.page,
          gap: spacing.md,
        }}
      >
        <Image
          source={require("../../../assets/brand/mark.png")}
          style={{ width: 48, height: 48, borderRadius: radius.pill }}
          contentFit="contain"
          accessibilityLabel="Unlock Paradise"
        />
        <EditorialTitle accessibilityRole="header" size="section">
          Make it your own
        </EditorialTitle>
        <Text style={{ ...typography.body, color: colors.muted }}>
          Your traveler profile and membership will appear here when sign-in is
          available. For now, make yourself at home on the map.
        </Text>
        <Action
          label="View map"
          trailingIcon="arrow"
          onPress={() => router.navigate("/")}
        />
      </View>
      <View
        style={{
          gap: spacing.md,
          borderTopWidth: 1,
          borderTopColor: colors.line,
          paddingTop: spacing.lg,
        }}
      >
        <EditorialTitle accessibilityRole="header" size="section">
          Appearance
        </EditorialTitle>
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
        <EditorialTitle accessibilityRole="header" size="section">
          We’re here to help
        </EditorialTitle>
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
