import * as Apple from "expo-apple-authentication";
import { Image } from "expo-image";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { ParadiseCompass } from "@/components/paradise-compass";
import { palette, radius, spacing, useAppTheme } from "@/theme";

const google = require("../../../assets/brand/sign-in/google.svg");
const appleEnabled =
  Platform.OS === "ios" && process.env.EXPO_PUBLIC_APPLE_SIGN_IN === "true";

export function SignInProviders({
  onGoogle,
  onApple,
  googleBusy = false,
  disabled = false,
  overPhoto = false,
}: {
  onApple?: () => void;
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
        {appleEnabled && onApple && (
          <Apple.AppleAuthenticationButton
            buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={Apple.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={24}
            style={{ width: 48, height: 48 }}
            onPress={() => {
              if (!disabled && !googleBusy) onApple();
            }}
          />
        )}
      </View>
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
