import { Image } from "expo-image";
import { View } from "react-native";
import type { ReactNode } from "react";
import { EditorialTitle } from "./editorial-title";
import { spacing } from "@/theme";

export function BrandHeader({
  actions,
  inverted = false,
}: {
  actions?: ReactNode;
  inverted?: boolean;
}) {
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
      <EditorialTitle
        size="card"
        color={inverted ? "#ffffff" : undefined}
        style={{ flex: 1 }}
      >
        Unlock Paradise
      </EditorialTitle>
      {actions}
    </View>
  );
}
