import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useAppTheme, spacing, radius, typography } from "@/theme";
export function Action({
  label,
  onPress,
  busy = false,
  variant = "primary",
  style,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  variant?: "primary" | "secondary" | "quiet";
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor:
            variant === "primary"
              ? colors.accent
              : variant === "secondary"
                ? colors.raised
                : "transparent",
          opacity: pressed || busy ? 0.7 : 1,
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
      <Text
        style={{
          ...typography.label,
          color: variant === "primary" ? colors.onAccent : colors.accent,
          opacity: busy ? 0 : 1,
        }}
      >
        {label}
      </Text>
      {busy && (
        <View style={{ position: "absolute" }}>
          <ActivityIndicator
            color={variant === "primary" ? colors.onAccent : colors.accent}
          />
        </View>
      )}
    </Pressable>
  );
}
