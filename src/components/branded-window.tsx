import { createContext, useEffect, useRef, type ReactNode } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  GestureHandlerRootView,
  Pressable,
} from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useReducedLoadingMotion } from "@/lib/loading-motion";
import { palette, radius, spacing, useAppTheme } from "@/theme";
import { EditorialTitle } from "./editorial-title";
import { Icon, type IconName } from "./icon";
import { RoundAction } from "./round-action";

const openCurve = Easing.bezier(0.19, 1, 0.32, 1);
const closeCurve = Easing.inOut(Easing.cubic);
type DismissWindow = (afterDismiss?: () => void) => void;
export const WindowDismiss = createContext<DismissWindow>(() => {});

export function BrandedWindow({
  title,
  icon,
  onClose,
  drawer = false,
  compact = false,
  children,
  footer,
  presentation,
}: {
  title?: string;
  icon?: IconName;
  onClose: () => void;
  drawer?: boolean;
  compact?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  presentation?: {
    panelStyle: StyleProp<ViewStyle>;
    background: ReactNode;
    headerLeading: ReactNode;
    closeStyle: StyleProp<ViewStyle>;
  };
}) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const inWindow = useWindowDimensions();
  const reduced = useReducedLoadingMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  const closing = useRef(false);
  const nextAction = useRef<() => void>(undefined);
  const drawerWidth = Math.min(inWindow.width * 0.86, 380);
  const shade = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const panel = useAnimatedStyle(() => {
    const visibility = progress.get();
    return {
      opacity: drawer ? 1 : visibility,
      transform: [
        { translateX: drawer ? (1 - visibility) * drawerWidth : 0 },
        { translateY: drawer ? 0 : (1 - visibility) * 10 },
        { scale: drawer ? 1 : 0.99 + 0.01 * visibility },
      ],
    };
  });
  useEffect(() => () => cancelAnimation(progress), [progress]);

  function show() {
    if (!closing.current)
      progress.set(
        withTiming(1, {
          duration: reduced ? 0 : drawer ? 340 : 245,
          easing: openCurve,
        }),
      );
  }

  function didClose() {
    const after = nextAction.current;
    nextAction.current = undefined;
    onClose();
    after?.();
  }

  function dismiss(afterDismiss?: () => void) {
    if (closing.current) return;
    closing.current = true;
    nextAction.current = afterDismiss;
    if (reduced) {
      didClose();
      return;
    }
    progress.set(
      withTiming(
        0,
        {
          duration: drawer ? 235 : 175,
          easing: closeCurve,
        },
        (finished) => {
          if (finished) scheduleOnRN(didClose);
        },
      ),
    );
  }

  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onShow={show}
      onRequestClose={() => dismiss()}
    >
      <GestureHandlerRootView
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
          style={[
            StyleSheet.absoluteFill,
            styles.shade,
            shade,
            drawer && { top: insets.top },
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            accessible={false}
            onPress={() => dismiss()}
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.panel,
            panel,
            { backgroundColor: drawer ? palette.dark.surface : colors.surface },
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
            presentation?.panelStyle,
          ]}
        >
          {presentation?.background}
          <View
            style={[
              styles.header,
              compact && { marginBottom: spacing.xs },
              presentation && styles.customHeader,
            ]}
          >
            {presentation?.headerLeading}
            {icon && (
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: radius.control,
                  backgroundColor: colors.raised,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name={icon} color={colors.accent} size={21} />
              </View>
            )}
            {title && (
              <EditorialTitle
                size={compact ? "card" : "section"}
                color={drawer ? palette.dark.text : undefined}
                accessibilityRole="header"
                style={{ flex: 1 }}
              >
                {title}
              </EditorialTitle>
            )}
            <RoundAction
              icon="close"
              nativeTouch
              color={drawer ? palette.dark.text : undefined}
              label={drawer ? "Close menu" : "Close dialog"}
              onPress={() => dismiss()}
              style={presentation?.closeStyle}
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
            <WindowDismiss value={dismiss}>{children}</WindowDismiss>
          </ScrollView>
          {footer}
        </Animated.View>
      </GestureHandlerRootView>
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
  customHeader: {
    justifyContent: "space-between",
    paddingLeft: 0,
    marginBottom: 0,
  },
});
