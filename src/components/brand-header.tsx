import { Image } from "expo-image";
import { Text, View } from "react-native";
import type { ReactNode } from "react";
import { spacing, useAppTheme } from "@/theme";

export function BrandHeader({
  actions,
  inverted = false,
}: {
  actions?: ReactNode;
  inverted?: boolean;
}) {
  const { colors, typography } = useAppTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
        minHeight: 48,
      }}
    >
      <Image
        source={require("../../assets/brand/mark.png")}
        style={{ width: 34, height: 34, borderRadius: 11 }}
        accessible={false}
      />
      <Text
        style={{
          ...typography.wordmark,
          color: inverted ? "#ffffff" : colors.text,
          flex: 1,
        }}
      >
        Unlock Paradise
      </Text>
      {actions}
    </View>
  );
}
