import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EditorialTitle } from "@/components/editorial-title";
import { mapGuide } from "@/features/map/map-guide";
import { plannerGuide } from "@/features/trips/planner-tips";
import { radius, spacing, useAppTheme } from "@/theme";

export default function FeatureTips() {
  const { colors, typography } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.page,
        gap: spacing.md,
        paddingBottom: spacing.xl + bottom,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="title">
        Tips
      </EditorialTitle>
      {mapGuide.steps.map(({ key, title, text }) => (
        <View
          key={key}
          style={{
            padding: spacing.md,
            gap: spacing.xs,
            backgroundColor: colors.surface,
            borderRadius: radius.card,
          }}
        >
          <Text
            accessibilityRole="header"
            style={{ ...typography.label, color: colors.text }}
          >
            {title}
          </Text>
          <Text style={{ ...typography.body, color: colors.muted }}>
            {text}
          </Text>
        </View>
      ))}
      <EditorialTitle accessibilityRole="header" size="title">
        Planning help
      </EditorialTitle>
      {plannerGuide.steps.map(({ key, title, text }) => (
        <View
          key={key}
          style={{
            padding: spacing.md,
            gap: spacing.xs,
            backgroundColor: colors.surface,
            borderRadius: radius.card,
          }}
        >
          <Text
            accessibilityRole="header"
            style={{ ...typography.label, color: colors.text }}
          >
            {title}
          </Text>
          <Text style={{ ...typography.body, color: colors.muted }}>
            {text}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}
