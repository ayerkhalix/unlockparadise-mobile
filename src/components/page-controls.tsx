import { Text, View } from "react-native";
import { RoundAction } from "@/components/round-action";
import { spacing, useAppTheme } from "@/theme";

export function PageControls({
  page,
  count,
  label,
  onPage,
}: {
  page: number;
  count: number;
  label: string;
  onPage: (page: number) => void;
}) {
  const { colors, typography } = useAppTheme();
  if (count < 2) return null;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: spacing.sm,
      }}
    >
      <RoundAction
        icon="back"
        label={`Previous ${label}`}
        disabled={page === 0}
        onPress={() => onPage(page - 1)}
      />
      <Text
        accessibilityLabel={`${page + 1} of ${count}`}
        style={{
          ...typography.captionStrong,
          color: colors.muted,
          fontVariant: ["tabular-nums"],
          minWidth: 48,
          textAlign: "center",
        }}
      >
        {page + 1} / {count}
      </Text>
      <RoundAction
        icon="chevron"
        label={`Next ${label}`}
        disabled={page >= count - 1}
        onPress={() => onPage(page + 1)}
      />
    </View>
  );
}
