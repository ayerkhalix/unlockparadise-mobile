import { Text, View } from "react-native";
import { Icon } from "@/components/icon";
import { brand, radius, spacing, useAppTheme } from "@/theme";

export function ExplorerPlusBadge() {
  const { typography } = useAppTheme();
  return (
    <View
      style={{
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.xs,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderRadius: radius.pill,
        backgroundColor: brand.goldWash,
      }}
    >
      <Icon name="lock" color={brand.goldInk} size={13} />
      <Text style={{ ...typography.captionStrong, color: brand.goldInk }}>
        Explorer+
      </Text>
    </View>
  );
}
