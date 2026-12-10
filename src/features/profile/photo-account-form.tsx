import { useRef, type ComponentRef, type PropsWithChildren } from "react";
import { Image } from "expo-image";
import { BrandWordmark } from "@/components/brand-wordmark";
import {
  KeyboardAvoidingView,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useInputReveal } from "@/lib/use-input-reveal";
import { RoundAction } from "@/components/round-action";
import { palette, spacing } from "@/theme";
import { SignInScenery } from "./sign-in-scenery";

export function PhotoAccountForm({
  children,
  onBack,
  compact = false,
}: PropsWithChildren<{ onBack: () => void; compact?: boolean }>) {
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const horizontalPadding = Math.max(insets.left, insets.right) + spacing.page;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const keyboard = useInputReveal(scroll);

  return (
    <SignInScenery form onAccessibilityEscape={onBack}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          contentInsetAdjustmentBehavior="never"
          {...keyboard.scrollProps}
          contentContainerStyle={{
            width: "100%",
            maxWidth: 460,
            alignSelf: "center",
            paddingHorizontal: horizontalPadding,
            paddingTop: Math.max(
              insets.top + 48 + spacing.md,
              height * (compact ? 0.105 : 0.16),
            ),
            paddingBottom:
              insets.bottom + spacing.xl + keyboard.keyboardOverlap,
            gap: spacing.md,
          }}
        >
          <View
            style={{
              alignItems: "center",
              gap: spacing.xs,
              marginBottom: spacing.sm,
            }}
          >
            <Image
              source={require("../../../assets/brand/mark.png")}
              style={{ width: 50, height: 50, borderRadius: 14 }}
              accessible={false}
            />
            <BrandWordmark
              centered
              width={Math.min(width, 460) - 2 * horizontalPadding}
              color={palette.dark.text}
            />
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          top: insets.top + spacing.xs,
          left: insets.left + spacing.md,
        }}
      >
        <RoundAction
          icon="back"
          label="Go back"
          color={palette.dark.text}
          style={{ backgroundColor: "rgba(8,26,39,0.58)" }}
          onPress={onBack}
        />
      </View>
    </SignInScenery>
  );
}
