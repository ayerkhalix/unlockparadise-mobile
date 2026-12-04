import { Pressable, type StyleProp, type ViewStyle } from "react-native";
import { Icon, type IconName } from "./icon";
import { ParadiseCompass, useDelayedLoading } from "./paradise-compass";
import { radius, useAppTheme } from "@/theme";

export function RoundAction({
  icon,
  label,
  onPress,
  busy = false,
  disabled = false,
  expanded,
  color,
  style,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  expanded?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
  const showLoading = useDelayedLoading(busy);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: busy || disabled, expanded }}
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: 48,
          height: 48,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radius.pill,
          backgroundColor: "transparent",
          opacity: disabled ? 0.35 : pressed ? 0.78 : 1,
        },
        style,
      ]}
    >
      {showLoading ? (
        <ParadiseCompass immediate size="small" color={colors.accent} />
      ) : (
        <Icon name={icon} size={20} color={color} />
      )}
    </Pressable>
  );
}
