import {
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Pressable as GesturePressable } from "react-native-gesture-handler";
import { useAppTheme, palette, spacing, radius } from "@/theme";
import { Icon, type IconName } from "./icon";
import { ParadiseCompass, useDelayedLoading } from "./paradise-compass";
import { UnreadDot } from "./unread-dot";
export function Action({
  label,
  onPress,
  nativeTouch = false,
  busy = false,
  disabled = false,
  selected,
  variant = "primary",
  style,
  trailingIcon,
  iconPlacement,
  subtitle,
  align = "center",
  displayLabel,
  compact = false,
  tone,
  textColor,
  unread = false,
}: {
  label: string;
  onPress: (event: {
    nativeEvent: Pick<GestureResponderEvent["nativeEvent"], "pageX" | "pageY">;
  }) => void;
  nativeTouch?: boolean;
  busy?: boolean;
  disabled?: boolean;
  selected?: boolean;
  variant?: "primary" | "secondary" | "quiet" | "danger";
  style?: StyleProp<ViewStyle>;
  trailingIcon?: IconName;
  iconPlacement?: "top" | "leading";
  subtitle?: string;
  align?: "center" | "leading";
  displayLabel?: string;
  compact?: boolean;
  tone?: "photo";
  textColor?: string;
  unread?: boolean;
}) {
  const { colors: themeColors, typography } = useAppTheme();
  const photo = tone === "photo";
  const colors = photo ? palette.dark : themeColors;
  const TouchTarget = nativeTouch ? GesturePressable : Pressable;
  const showLoading = useDelayedLoading(busy);
  const ink =
    textColor ??
    (variant === "primary"
      ? colors.onAction
      : variant === "danger"
        ? colors.danger
        : photo && variant === "secondary"
          ? colors.text
          : colors.accent);
  const filled = variant === "primary";
  const outlined = variant === "secondary" || variant === "danger";
  const icon = trailingIcon && (
    <Icon
      name={trailingIcon}
      color={ink}
      size={displayLabel === "" ? 24 : compact ? 16 : 18}
    />
  );
  return (
    <TouchTarget
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={subtitle}
      accessibilityState={{ disabled: busy || disabled, busy, selected }}
      hitSlop={compact ? 2 : undefined}
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: filled
            ? colors.action
            : pressed || selected
              ? colors.raised
              : outlined && !photo
                ? colors.surface
                : "transparent",
          borderWidth: outlined ? 1 : 0,
          borderColor: selected
            ? colors.accent
            : photo
              ? colors.muted
              : colors.line,
          opacity: disabled || busy ? 0.6 : filled && pressed ? 0.82 : 1,
          minHeight: compact ? 44 : 48,
          paddingVertical: compact ? spacing.xs : spacing.sm,
          paddingHorizontal: compact
            ? spacing.md
            : filled
              ? spacing.page
              : spacing.md,
          borderRadius: radius.control,
          borderCurve: "continuous",
          justifyContent: "center",
          alignItems: "center",
        },
        style,
      ]}
    >
      {/* Keep the label's native parent stable when a save closes the screen. */}
      <View
        collapsable={false}
        style={{
          flexDirection:
            iconPlacement === "top"
              ? "column-reverse"
              : iconPlacement === "leading"
                ? "row-reverse"
                : "row",
          alignItems: "center",
          justifyContent: align === "leading" ? "space-between" : "center",
          gap: displayLabel === "" ? 0 : compact ? spacing.xs : spacing.sm,
          opacity: showLoading ? 0 : 1,
          width: align === "leading" ? "100%" : undefined,
        }}
      >
        <Text
          style={{
            ...(compact ? typography.captionStrong : typography.label),
            color: ink,
            flexShrink: 1,
            textAlign: align === "leading" ? "left" : "center",
          }}
        >
          {displayLabel ?? label}
        </Text>
        {unread ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
            }}
          >
            <UnreadDot />
            {icon}
          </View>
        ) : (
          icon
        )}
      </View>
      {!!subtitle && (
        <Text
          style={{
            ...typography.caption,
            color: ink,
            opacity: showLoading ? 0 : 0.8,
            textAlign: "center",
          }}
        >
          {subtitle}
        </Text>
      )}
      {showLoading && (
        <View style={{ position: "absolute" }}>
          <ParadiseCompass immediate size="small" color={ink} />
        </View>
      )}
    </TouchTarget>
  );
}
