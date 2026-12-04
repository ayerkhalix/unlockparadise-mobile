import {
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useAppTheme, palette, spacing, radius } from "@/theme";
import { Icon, type IconName } from "./icon";
import { ParadiseCompass, useDelayedLoading } from "./paradise-compass";
export function Action({
  label,
  onPress,
  busy = false,
  disabled = false,
  selected,
  variant = "primary",
  style,
  trailingIcon,
  align = "center",
  displayLabel,
  compact = false,
  tone,
}: {
  label: string;
  onPress: (event: GestureResponderEvent) => void;
  busy?: boolean;
  disabled?: boolean;
  selected?: boolean;
  variant?: "primary" | "secondary" | "quiet" | "danger";
  style?: StyleProp<ViewStyle>;
  trailingIcon?: IconName;
  align?: "center" | "leading";
  displayLabel?: string;
  compact?: boolean;
  tone?: "photo";
}) {
  const { colors: themeColors, typography } = useAppTheme();
  const photo = tone === "photo";
  const colors = photo ? palette.dark : themeColors;
  const showLoading = useDelayedLoading(busy);
  const ink =
    variant === "primary"
      ? colors.onAction
      : variant === "danger"
        ? colors.danger
        : photo && variant === "secondary"
          ? colors.text
          : colors.accent;
  const filled = variant === "primary";
  const outlined = variant === "secondary" || variant === "danger";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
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
          flexDirection: "row",
          alignItems: "center",
          justifyContent: align === "leading" ? "space-between" : "center",
          gap: compact ? spacing.xs : spacing.sm,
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
        {trailingIcon && (
          <Icon name={trailingIcon} color={ink} size={compact ? 16 : 18} />
        )}
      </View>
      {showLoading && (
        <View style={{ position: "absolute" }}>
          <ParadiseCompass immediate size="small" color={ink} />
        </View>
      )}
    </Pressable>
  );
}
