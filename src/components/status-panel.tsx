import { ActivityIndicator, Text, View } from "react-native";
import { Action } from "./action";
import { spacing, useAppTheme } from "@/theme";

export function StatusPanel({
  title,
  message,
  loading,
  onRetry,
  inset = true,
}: {
  title: string;
  message?: string;
  loading?: boolean;
  onRetry?: () => void;
  inset?: boolean;
}) {
  const { colors, typography } = useAppTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ padding: inset ? spacing.page : 0, gap: spacing.md }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
        }}
      >
        {loading && (
          <ActivityIndicator color={colors.accent} accessible={false} />
        )}
        <Text
          accessibilityRole="header"
          style={{ ...typography.section, color: colors.text, flexShrink: 1 }}
        >
          {title}
        </Text>
      </View>
      {message && (
        <Text selectable style={{ ...typography.body, color: colors.muted }}>
          {message}
        </Text>
      )}
      {onRetry && (
        <Action
          label="Try again"
          onPress={onRetry}
          busy={loading}
          variant="secondary"
        />
      )}
    </View>
  );
}
