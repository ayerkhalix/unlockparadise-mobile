import { Platform, StyleSheet, View } from "react-native";

export function PhotoShade({
  caption = false,
  gradient,
}: {
  caption?: boolean;
  gradient?: string;
}) {
  const shade =
    gradient ??
    (caption
      ? "linear-gradient(180deg, rgba(3,24,30,0) 30%, rgba(3,24,30,0.12) 52%, rgba(3,24,30,0.80) 100%)"
      : "linear-gradient(180deg, rgba(3,24,30,0.18) 0%, rgba(3,24,30,0) 38%, rgba(3,24,30,0.88) 100%)");
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        Platform.select({
          web: { backgroundImage: shade },
          default: { experimental_backgroundImage: shade },
        }),
      ]}
    />
  );
}
