import type { PropsWithChildren } from "react";
import { Platform, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RoundAction } from "@/components/round-action";
import { palette, spacing } from "@/theme";
import { SignInScenery } from "./sign-in-scenery";

export function PhotoAccountForm({
  children,
  onBack,
}: PropsWithChildren<{ onBack: () => void }>) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  return (
    <SignInScenery form onAccessibilityEscape={onBack}>
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          width: "100%",
          maxWidth: 460,
          alignSelf: "center",
          paddingLeft: insets.left + spacing.page,
          paddingRight: insets.right + spacing.page,
          paddingTop: Math.max(insets.top + 48 + spacing.lg, height * 0.3),
          paddingBottom: insets.bottom + spacing.xl,
          gap: spacing.md,
        }}
      >
        {children}
      </ScrollView>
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
