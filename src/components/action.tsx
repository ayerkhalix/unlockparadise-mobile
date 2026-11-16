import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useAppTheme, spacing, radius, typography } from "@/theme";
import { Icon, type IconName } from "./icon";
export function Action({
  label,
  onPress,
  busy = false,
  disabled = false,
  variant = "primary",
  style,
  trailingIcon,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "quiet";
  style?: StyleProp<ViewStyle>;
  trailingIcon?: IconName;
}) {
  const { colors } = useAppTheme();
  const ink = variant === "primary" ? colors.onAction : colors.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy || disabled, busy }}
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor:
            variant === "primary"
              ? colors.action
              : variant === "secondary"
                ? colors.raised
                : "transparent",
          opacity: pressed || busy || disabled ? 0.7 : 1,
          minHeight: 48,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.page,
          borderRadius: radius.control,
          borderCurve: "continuous",
          justifyContent: "center",
          alignItems: "center",
        },
        style,
      ]}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.sm,
          opacity: busy ? 0 : 1,
        }}
      >
        <Text
          style={{
            ...typography.label,
            color: ink,
            flexShrink: 1,
            textAlign: "center",
          }}
        >
          {label}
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
