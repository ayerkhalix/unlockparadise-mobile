import {
  createContext,
  useContext,
  useState,
  type PropsWithChildren,
} from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { spacing, useAppTheme } from "@/theme";
import { BrandHeader } from "./brand-header";

const HeaderScrollContext = createContext<{
  headerInset: number;
  onScroll?: ReturnType<typeof useAnimatedScrollHandler>;
  resetHeader?: () => void;
}>({ headerInset: 0 });

export function useTabHeader() {
  return useContext(HeaderScrollContext);
}

export function TabHeader({ children }: PropsWithChildren) {
  const { top } = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const [height, setHeight] = useState(48 + 2 * spacing.xs);
  const [hidden, setHidden] = useState(false);
  const previousY = useSharedValue(0);
  const offset = useSharedValue(0);
  const direction = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(
    ({ contentOffset, contentSize, layoutMeasurement }) => {
      const y = Math.max(
        0,
        Math.min(
          contentOffset.y,
          contentSize.height - layoutMeasurement.height,
        ),
      );
      const delta = y - previousY.get();
      const nextDirection = Math.sign(delta);
      // A reversal has to travel farther than a continuation in the same direction.
      const threshold = nextDirection === direction.get() ? 1 : 8;
      if (y !== 0 && Math.abs(delta) < threshold) return;
      previousY.set(y);
      direction.set(y === 0 ? 0 : nextDirection);
      offset.set(
        y === 0 ? 0 : Math.max(0, Math.min(y, height, offset.get() + delta)),
      );
    },
  );
  const translation = useAnimatedStyle(() => ({
    transform: [{ translateY: -offset.get() }],
  }));
  useAnimatedReaction(
    () => !reduceMotion && offset.get() >= height - 0.5,
    (next, previous) => {
      if (next !== previous) scheduleOnRN(setHidden, next);
    },
  );

  function resetHeader() {
    previousY.set(0);
    offset.set(0);
    direction.set(0);
  }

  return (
    <HeaderScrollContext.Provider
      value={{
        headerInset: reduceMotion ? 0 : height,
        onScroll: reduceMotion ? undefined : onScroll,
        resetHeader,
      }}
    >
      <View
        style={{ flex: 1, paddingTop: top, backgroundColor: colors.background }}
      >
        {reduceMotion && <BrandHeader compact />}
        <View style={{ flex: 1 }}>
          {children}
          {!reduceMotion && (
            <View pointerEvents="box-none" style={styles.overlay}>
              <Animated.View
                pointerEvents={hidden ? "none" : "auto"}
                accessibilityElementsHidden={hidden}
                importantForAccessibility={
                  hidden ? "no-hide-descendants" : "auto"
                }
                style={[{ backgroundColor: colors.background }, translation]}
              >
                <BrandHeader
                  compact
                  onLayout={({ nativeEvent }) =>
                    setHeight(nativeEvent.layout.height)
                  }
                />
              </Animated.View>
            </View>
          )}
        </View>
      </View>
    </HeaderScrollContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    overflow: "hidden",
  },
});
