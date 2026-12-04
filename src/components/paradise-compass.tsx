import { useEffect, useState } from "react";
import { View, type ColorValue } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { loadingMotion, useAppTheme } from "@/theme";
import { useReducedLoadingMotion } from "@/lib/loading-motion";

const sizes = { small: 18, medium: 28, large: 44 };

export function useDelayedLoading(busy: boolean) {
  const [wasBusy, setWasBusy] = useState(busy);
  const [visible, setVisible] = useState(false);
  if (wasBusy !== busy) {
    setWasBusy(busy);
    setVisible(false);
  }
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(
      () => setVisible(true),
      loadingMotion.indicatorDelay,
    );
    return () => clearTimeout(timer);
  }, [busy]);
  return busy && visible;
}

export function ParadiseCompass({
  size = "medium",
  color,
  immediate = false,
}: {
  size?: keyof typeof sizes;
  color?: ColorValue;
  immediate?: boolean;
}) {
  const { colors } = useAppTheme();
  const reduced = useReducedLoadingMotion();
  const delayed = useDelayedLoading(!immediate);
  const visible = immediate || delayed;
  const turn = useSharedValue(0);
  const dimension = sizes[size];
  const ink = color ?? colors.accent;
  const tick = Math.round(dimension * 0.13);
  const needleHalf = Math.round(dimension * 0.12);
  const needleHeight = Math.round(dimension * 0.27);

  useEffect(() => {
    if (!visible || reduced) return;
    turn.set(0);
    turn.set(
      withRepeat(
        withTiming(360, {
          duration: loadingMotion.compassCycle,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
      ),
    );
    return () => cancelAnimation(turn);
  }, [reduced, turn, visible]);
  const spin = useAnimatedStyle(() => ({
    transform: [{ rotate: reduced ? "32deg" : turn.get() + 32 + "deg" }],
  }));

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: dimension, height: dimension }}
    >
      {visible && (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: dimension,
            borderWidth: 1,
            borderColor: ink,
          }}
        >
          <View
            style={{
              position: "absolute",
              top: 0,
              width: 1,
              height: tick,
              backgroundColor: ink,
            }}
          />
          <View
            style={{
              position: "absolute",
              bottom: 0,
              width: 1,
              height: tick,
              backgroundColor: ink,
            }}
          />
          <View
            style={{
              position: "absolute",
              left: 0,
              width: tick,
              height: 1,
              backgroundColor: ink,
            }}
          />
          <View
            style={{
              position: "absolute",
              right: 0,
              width: tick,
              height: 1,
              backgroundColor: ink,
            }}
          />
          <Animated.View style={[{ alignItems: "center" }, spin]}>
            <View
              style={{
                width: 0,
                height: 0,
                borderLeftWidth: needleHalf,
                borderRightWidth: needleHalf,
                borderBottomWidth: needleHeight,
                borderColor: "transparent",
                borderBottomColor: ink,
              }}
            />
            <View
              style={{
                width: 0,
                height: 0,
                borderLeftWidth: needleHalf,
                borderRightWidth: needleHalf,
                borderTopWidth: needleHeight,
                borderColor: "transparent",
                borderTopColor: color ?? colors.muted,
                opacity: 0.56,
              }}
            />
          </Animated.View>
        </View>
      )}
    </View>
  );
}
