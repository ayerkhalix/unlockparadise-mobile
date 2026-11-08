import { Pressable, Text } from "react-native";
import { useAppTheme, spacing, radius, typography } from "@/theme";
export function Action({
  label,
  onPress,
  busy = false,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: colors.accent,
        opacity: pressed || busy ? 0.7 : 1,
        minHeight: 48,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.page,
        borderRadius: radius.control,
        borderCurve: "continuous",
        justifyContent: "center",
        alignItems: "center",
      })}
    >
      <Text style={{ ...typography.label, color: colors.onAccent }}>
        {busy ? "Loading…" : label}
      </Text>
    </Pressable>
  );
}
