import { Image } from "expo-image";
import { router } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { BrandWordmark } from "@/components/brand-wordmark";
import { EditorialTitle } from "@/components/editorial-title";
import { nativeGoogleEnabled } from "@/lib/auth/actions";
import { palette, radius, spacing } from "@/theme";
import { SignInProviders } from "./sign-in-providers";
import { SignInScenery } from "./sign-in-scenery";

const paradiseMark = require("../../../assets/brand/app-icon-foreground.png");

export function SignInEntry({
  onContinueAsGuest,
}: {
  onContinueAsGuest?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const inProfile = !onContinueAsGuest;
  const compact = height < 720 || fontScale >= 1.35;
  const frame = Math.min(
    440,
    width - insets.left - insets.right - spacing.page * 2,
  );
  const markHeight = compact ? 72 : 104;

  return (
    <SignInScenery onAccessibilityEscape={onContinueAsGuest}>
      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: "center",
          paddingTop: Math.max(
            insets.top + (inProfile ? 80 : spacing.lg),
            height * (inProfile ? 0.31 : compact ? 0.16 : 0.24),
          ),
          paddingBottom: inProfile ? spacing.lg : insets.bottom + spacing.md,
          paddingLeft: insets.left + spacing.page,
          paddingRight: insets.right + spacing.page,
          gap: compact ? spacing.lg : spacing.xl,
        }}
      >
        <View
          style={{
            flexGrow: 1,
            alignItems: "center",
            justifyContent: inProfile ? "flex-end" : "center",
            gap: compact ? spacing.lg : spacing.xl,
          }}
        >
          <View style={{ width: frame, alignItems: "center", gap: spacing.sm }}>
            <View
              style={{
                height: markHeight,
                width: markHeight,
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
              }}
            >
              <Image
                source={paradiseMark}
                accessible={false}
                contentFit="contain"
                style={{ width: markHeight * 1.94, height: markHeight * 1.94 }}
              />
            </View>
            <BrandWordmark width={frame} color={palette.dark.text} prominent />
            {inProfile && (
              <EditorialTitle
                size="display"
                accessibilityRole="header"
                color={palette.dark.text}
                style={{ marginTop: spacing.sm, textAlign: "center" }}
              >
                Your Palawan story
              </EditorialTitle>
            )}
          </View>
          <View style={{ width: Math.min(frame, 352), gap: spacing.sm }}>
            <Action
              label="Sign in"
              tone="photo"
              style={styles.button}
              onPress={() => router.push("/sign-in-email")}
            />
            <Action
              label="Register"
              variant="secondary"
              tone="photo"
              style={styles.button}
              onPress={() => router.push("/sign-up")}
            />
            <SignInProviders
              overPhoto
              onGoogle={
                nativeGoogleEnabled
                  ? () =>
                      router.push({
                        pathname: "/sign-in-email",
                        params: { provider: "google" },
                      })
                  : undefined
              }
            />
          </View>
        </View>
        {onContinueAsGuest && (
          <Action
            label="Continue as guest"
            variant="quiet"
            tone="photo"
            onPress={onContinueAsGuest}
          />
        )}
      </ScrollView>
    </SignInScenery>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 52, borderRadius: radius.pill },
});
