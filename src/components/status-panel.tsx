import { ActivityIndicator, Text, View } from "react-native";
import { Action } from "./action";
import { spacing, typography, useAppTheme } from "@/theme";

export function StatusPanel({
  title,
  message,
  loading,
  onRetry,
}: {
  title: string;
  message?: string;
  loading?: boolean;
  onRetry?: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ padding: spacing.page, gap: spacing.md }}
    >
      {loading && (
        <ActivityIndicator color={colors.accent} accessibilityLabel={title} />
      )}
      <Text
        accessibilityRole="header"
        style={{ ...typography.section, color: colors.text }}
      >
        {title}
      </Text>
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
