import { useRef, type ComponentRef, type PropsWithChildren } from "react";
import { Image } from "expo-image";
import { BrandWordmark } from "@/components/brand-wordmark";
import {
  KeyboardAvoidingView,
  ScrollView,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReducedMotion } from "react-native-reanimated";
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
  const reduceMotion = useReducedMotion();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);

  function revealInput(viewportHeight: number) {
    const form = scroll.current;
    const content = form?.getInnerViewRef();
    const input = TextInput.State.currentlyFocusedInput();
    if (!form || !content || !input) return;
    input.measureLayout(content, (_x, y, _width, inputHeight) => {
      if (TextInput.State.currentlyFocusedInput() !== input) return;
      const top = Math.max(0, y - spacing.sm);
      const bottom = Math.min(
        y + inputHeight + spacing.md,
        top + viewportHeight,
      );
      const target = Math.min(
        Math.max(offset.current, bottom - viewportHeight),
        top,
      );
      if (target !== offset.current) {
        form.scrollTo({
          y: target,
          animated: !reduceMotion,
        });
      }
    });
  }

  return (
    <SignInScenery form onAccessibilityEscape={onBack}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          contentInsetAdjustmentBehavior="never"
          onLayout={({ nativeEvent }) => revealInput(nativeEvent.layout.height)}
          onScroll={({ nativeEvent }) => {
            offset.current = nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={32}
          contentContainerStyle={{
            width: "100%",
            maxWidth: 460,
            alignSelf: "center",
            paddingHorizontal: horizontalPadding,
            paddingTop: Math.max(
              insets.top + 48 + spacing.md,
              height * (compact ? 0.105 : 0.16),
            ),
            paddingBottom: insets.bottom + spacing.xl,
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
