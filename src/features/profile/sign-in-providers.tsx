import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ParadiseCompass } from "@/components/paradise-compass";
import { palette, radius, spacing, useAppTheme } from "@/theme";

const google = require("../../../assets/brand/sign-in/google.svg");
const apple = require("../../../assets/brand/sign-in/apple.png");

export function SignInProviders({
  onGoogle,
  googleBusy = false,
  disabled = false,
  overPhoto = false,
}: {
  onGoogle?: () => void;
  googleBusy?: boolean;
  disabled?: boolean;
  overPhoto?: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const muted = overPhoto ? palette.dark.muted : colors.muted;
  const divider = overPhoto ? palette.dark.line : colors.line;
  const googleDisabled = !onGoogle || disabled || googleBusy;
  const rule = {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: divider,
  };
  return (
    <View style={styles.group}>
      <View style={styles.row}>
        <View style={rule} />
        <Text style={{ ...typography.caption, color: muted }}>or</Text>
        <View style={rule} />
      </View>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue with Google"
          accessibilityHint={
            !onGoogle ? "Available in compatible app builds." : undefined
          }
          accessibilityState={{ disabled: googleDisabled, busy: googleBusy }}
          disabled={googleDisabled}
          onPress={onGoogle}
          style={({ pressed }) => [
            styles.button,
            !onGoogle && { opacity: 0.55 },
            pressed && { opacity: 0.76 },
          ]}
        >
          {googleBusy ? (
            <ParadiseCompass size="small" immediate />
          ) : (
            <Image source={google} accessible={false} style={styles.logo} />
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue with Apple"
          accessibilityState={{ disabled: true }}
          disabled
          style={styles.button}
        >
          <Image source={apple} accessible={false} style={styles.logo} />
        </Pressable>
      </View>
      <Text
        style={{ ...typography.caption, color: muted, textAlign: "center" }}
      >
        Apple sign in is coming soon.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    overflow: "hidden",
    backgroundColor: palette.light.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: { width: "100%", height: "100%" },
});
