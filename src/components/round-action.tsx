import { Pressable, type StyleProp, type ViewStyle } from "react-native";
import { Pressable as GesturePressable } from "react-native-gesture-handler";
import { Icon, type IconName } from "./icon";
import { ParadiseCompass, useDelayedLoading } from "./paradise-compass";
import { UnreadDot } from "./unread-dot";
import { radius, useAppTheme } from "@/theme";

export function RoundAction({
  icon,
  label,
  onPress,
  nativeTouch = false,
  busy = false,
  disabled = false,
  expanded,
  unread = false,
  color,
  style,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  nativeTouch?: boolean;
  busy?: boolean;
  disabled?: boolean;
  expanded?: boolean;
  unread?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
  const TouchTarget = nativeTouch ? GesturePressable : Pressable;
  const showLoading = useDelayedLoading(busy);
  return (
    <TouchTarget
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
      {unread && (
        <UnreadDot style={{ position: "absolute", right: 7, top: 8 }} />
      )}
    </TouchTarget>
  );
}
