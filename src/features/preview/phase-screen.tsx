import { Link } from "expo-router";
import { ScrollView, Text, View, Pressable } from "react-native";
import { useAppTheme, spacing, typography } from "@/theme";

export function PhaseScreen({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: spacing.page, gap: spacing.lg }}
    >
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
          Foundation preview · Account and planning features are in the next
          phases.
        </Text>
      </View>
      <Link href="/" asChild>
        <Pressable
          accessibilityRole="link"
          style={{ minHeight: 48, justifyContent: "center" }}
        >
          <Text style={{ ...typography.label, color: colors.accent }}>
            Back to Map
          </Text>
        </Pressable>
      </Link>
    </ScrollView>
  );
}
