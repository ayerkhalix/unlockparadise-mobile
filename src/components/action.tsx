import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useAppTheme, spacing, radius } from "@/theme";
import { Icon, type IconName } from "./icon";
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
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  selected?: boolean;
  variant?: "primary" | "secondary" | "quiet";
  style?: StyleProp<ViewStyle>;
  trailingIcon?: IconName;
  align?: "center" | "leading";
  displayLabel?: string;
}) {
  const { colors, typography } = useAppTheme();
  const ink = variant === "primary" ? colors.onAction : colors.accent;
  const filled = variant === "primary";
  const outlined = variant === "secondary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy || disabled, busy, selected }}
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: filled
            ? colors.action
            : pressed || selected
              ? colors.raised
              : outlined
                ? colors.surface
                : "transparent",
          borderWidth: outlined ? 1 : 0,
          borderColor: selected ? colors.accent : colors.line,
          opacity: disabled || busy ? 0.6 : filled && pressed ? 0.82 : 1,
          minHeight: 48,
          paddingVertical: spacing.sm,
          paddingHorizontal: filled ? spacing.page : spacing.md,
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
          gap: spacing.sm,
          opacity: busy ? 0 : 1,
          width: align === "leading" ? "100%" : undefined,
        }}
      >
        <Text
          style={{
            ...typography.label,
            color: ink,
            flexShrink: 1,
            textAlign: align === "leading" ? "left" : "center",
          }}
        >
          {displayLabel ?? label}
        </Text>
        {trailingIcon && <Icon name={trailingIcon} color={ink} size={18} />}
      </View>
      {busy && (
        <View style={{ position: "absolute" }}>
          <ActivityIndicator color={ink} />
        </View>
      )}
    </Pressable>
  );
}
