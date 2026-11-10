import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useAppTheme, spacing, typography, radius } from "@/theme";
import { Icon } from "@/components/icon";
import { Action } from "@/components/action";

export function PhaseScreen({
  title,
  description,
  icon = "trips",
}: {
  title: string;
  description: string;
  icon?: "trips" | "saved";
}) {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        padding: spacing.page,
        gap: spacing.lg,
        paddingBottom: spacing.xxl,
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          backgroundColor: colors.raised,
          borderRadius: radius.card,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={icon} color={colors.accent} size={32} />
      </View>
      <Text
        accessibilityRole="header"
        style={{ ...typography.title, color: colors.text }}
      >
        {title}
      </Text>
      <Text style={{ ...typography.body, color: colors.muted }}>
        {description}
      </Text>
      <View
        style={{
          paddingVertical: spacing.md,
          borderTopWidth: 1,
          borderTopColor: colors.line,
        }}
      >
        <Text style={{ ...typography.caption, color: colors.muted }}>
          Preview · This feature isn’t available yet.
        </Text>
      </View>
      <Action label="Explore Palawan" onPress={() => router.navigate("/")} />
    </ScrollView>
  );
}
