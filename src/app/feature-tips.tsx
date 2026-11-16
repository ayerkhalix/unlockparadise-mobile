import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { mapGuide, mapTips } from "@/features/map/map-guide";
import { plannerGuide } from "@/features/trips/planner-tips";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { radius, spacing, typography, useAppTheme } from "@/theme";

export default function FeatureTips() {
  const { colors } = useAppTheme();
  const { screenReader } = useAccessibilityPreferences();
  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.page,
        gap: spacing.md,
        paddingBottom: spacing.xl,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="title">
        Map tips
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
            {key === "marker"
              ? " In the map preview, choose an area from the selector."
              : ""}
          </Text>
        </View>
      ))}
      {!screenReader && (
        <Action
          label="Show tips on Map"
          variant="secondary"
          trailingIcon="arrow"
          onPress={() => {
            mapTips.requestReplay();
            router.navigate("/");
          }}
        />
      )}
      <EditorialTitle accessibilityRole="header" size="title">
        Planner tips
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
