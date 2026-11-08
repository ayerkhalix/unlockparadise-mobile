import {
  ScrollView,
  Text,
  View,
  Pressable,
  Linking,
  Switch,
} from "react-native";
import { Image } from "expo-image";
import { useAppTheme, spacing, typography } from "@/theme";

export function ProfileFoundation() {
  const { colors, scheme, preference, setPreference } = useAppTheme();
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
        Your traveler identity and membership will appear here once account
        features are connected.
      </Text>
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
          <Text style={{ ...typography.body, color: colors.text }}>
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
          onPress={() => setPreference("system")}
          style={{ minHeight: 48, justifyContent: "center" }}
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
            void Linking.openURL("mailto:support@unlockparadise.ph").catch(
              () => {},
            );
          }}
          style={{ minHeight: 48, justifyContent: "center" }}
        >
          <Text selectable style={{ ...typography.body, color: colors.accent }}>
            support@unlockparadise.ph
          </Text>
        </Pressable>
        <Text style={{ ...typography.caption, color: colors.muted }}>
          Foundation preview · S0
        </Text>
      </View>
    </ScrollView>
  );
}
