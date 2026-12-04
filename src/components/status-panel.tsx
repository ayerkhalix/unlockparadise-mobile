import { Text, View } from "react-native";
import { Action } from "./action";
import { ParadiseCompass } from "./paradise-compass";
import {
  SkeletonPlaceholder,
  type SkeletonLayout,
} from "./skeleton-placeholder";
import { spacing, useAppTheme } from "@/theme";

export function StatusPanel({
  title,
  message,
  loading,
  onRetry,
  inset = true,
  skeleton,
  skeletonHeight,
}: {
  title: string;
  message?: string;
  loading?: boolean;
  onRetry?: () => void;
  inset?: boolean;
  skeleton?: SkeletonLayout;
  skeletonHeight?: number;
}) {
  const { colors, typography } = useAppTheme();
  if (loading && skeleton)
    return (
      <View style={{ padding: inset ? spacing.page : 0 }}>
        <SkeletonPlaceholder
          label={title}
          layout={skeleton}
          photoHeight={skeletonHeight}
        />
      </View>
    );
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
        {loading && <ParadiseCompass />}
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
