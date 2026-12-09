import { View, type StyleProp, type ViewStyle } from "react-native";
import { brand } from "@/theme";

export function UnreadDot({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[
        { width: 8, height: 8, borderRadius: 4, backgroundColor: brand.unread },
        style,
      ]}
    />
  );
}
