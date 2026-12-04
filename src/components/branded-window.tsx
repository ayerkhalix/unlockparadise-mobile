import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  FadeIn,
  ReduceMotion,
  SlideInRight,
} from "react-native-reanimated";
import { radius, spacing, useAppTheme } from "@/theme";
import { EditorialTitle } from "./editorial-title";
import { RoundAction } from "./round-action";

const fade = FadeIn.duration(180).reduceMotion(ReduceMotion.System);
const slide = SlideInRight.springify()
  .duration(300)
  .dampingRatio(1)
  .reduceMotion(ReduceMotion.System);

export function BrandedWindow({
  title,
  onClose,
  drawer = false,
  compact = false,
  children,
}: {
  title: string;
  onClose: () => void;
  drawer?: boolean;
  compact?: boolean;
  children: ReactNode;
}) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          drawer
            ? { alignItems: "flex-end", paddingTop: insets.top }
            : {
                paddingTop: insets.top + spacing.md,
                paddingBottom: insets.bottom + spacing.md,
                paddingHorizontal: spacing.md,
              },
        ]}
      >
        <Animated.View
          entering={fade}
          style={[
            StyleSheet.absoluteFill,
            styles.shade,
            drawer && { top: insets.top },
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            accessible={false}
            onPress={onClose}
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          entering={drawer ? slide : fade}
          style={[
            styles.panel,
            { backgroundColor: colors.surface },
            compact && {
              maxWidth: 330,
              padding: spacing.sm,
              borderRadius: radius.card,
            },
            drawer && {
              height: "100%",
              width: "86%",
              maxWidth: 380,
              borderRadius: 0,
              borderTopLeftRadius: radius.sheet,
              paddingTop: spacing.md,
              paddingBottom: insets.bottom + spacing.md,
              paddingRight: insets.right + spacing.md,
            },
          ]}
        >
          <View
            style={[styles.header, compact && { marginBottom: spacing.xs }]}
          >
            <EditorialTitle
              size={compact ? "card" : "section"}
              accessibilityRole="header"
              style={{ flex: 1 }}
            >
              {title}
            </EditorialTitle>
            <RoundAction
              icon="close"
              label={drawer ? "Close menu" : "Close dialog"}
              onPress={onClose}
            />
          </View>
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              gap: spacing.sm,
              paddingBottom: spacing.xs,
            }}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "center", alignItems: "center" },
  shade: { backgroundColor: "rgba(4,18,27,0.56)" },
  panel: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "100%",
    padding: spacing.md,
    borderRadius: radius.sheet,
    borderCurve: "continuous",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: spacing.xs,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
});
