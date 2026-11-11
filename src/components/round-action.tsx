import {
  ActivityIndicator,
  Pressable,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Icon, type IconName } from "./icon";
import { radius, useAppTheme } from "@/theme";

export function RoundAction({
  icon,
  label,
  onPress,
  busy = false,
  color,
  style,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  busy?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: 48,
          height: 48,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radius.pill,
          backgroundColor: "transparent",
          opacity: pressed ? 0.78 : 1,
        },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <Icon name={icon} size={20} color={color} />
      )}
    </Pressable>
  );
}
