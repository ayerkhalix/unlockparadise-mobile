import { Text, type StyleProp, type TextStyle } from "react-native";
import { brand, radius, spacing, useAppTheme } from "@/theme";

export function ExplorerPlusBadge({
  free = false,
  compact = false,
  style,
}: {
  free?: boolean;
  compact?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const { colors, scheme, typography } = useAppTheme();
  return (
    <Text
      numberOfLines={compact ? 1 : undefined}
      adjustsFontSizeToFit={compact}
      minimumFontScale={compact ? 0.75 : undefined}
      style={[
        {
          ...typography.captionStrong,
          alignSelf: compact ? "center" : "flex-start",
          maxWidth: compact ? "100%" : undefined,
          fontSize: 11,
          lineHeight: 15,
          color: free
            ? scheme === "dark"
              ? "#9ecbff"
              : "#204d82"
            : colors.gold,
          backgroundColor: colors.background,
          borderWidth: 1,
          borderColor: free
            ? scheme === "dark"
              ? "#699bd0"
              : "#467cb7"
            : brand.explorerPlus,
          borderRadius: radius.control,
          paddingHorizontal: compact ? spacing.xs : spacing.sm,
          paddingVertical: 2,
          textAlign: "center",
          overflow: "hidden",
        },
        style,
      ]}
    >
      {free ? "Explorer" : "Explorer+"}
    </Text>
  );
}
