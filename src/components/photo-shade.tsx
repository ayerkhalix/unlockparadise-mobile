import { StyleSheet, View } from "react-native";

export function PhotoShade() {
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          experimental_backgroundImage:
            "linear-gradient(180deg, rgba(3,24,30,0.18) 0%, rgba(3,24,30,0) 38%, rgba(3,24,30,0.88) 100%)",
        },
      ]}
    />
  );
}
