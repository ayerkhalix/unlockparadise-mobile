import { useEffect, useState, type ComponentProps } from "react";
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

  useEffect(() => {
    if (!visible || reduced) return;
    turn.set(0);
    turn.set(
      withRepeat(
        withTiming(360, {
          duration: loadingMotion.compassCycle,
          easing: Easing.linear,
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
        <CompassDial
          dimension={dimension}
          ink={ink}
          tailColor={color ?? colors.muted}
          needleStyle={spin}
        />
      )}
    </View>
  );
}

export function CompassDial({
  dimension,
  ink,
  tailColor = ink,
  needleStyle,
}: {
  dimension: number;
  ink: ColorValue;
  tailColor?: ColorValue;
  needleStyle: ComponentProps<typeof Animated.View>["style"];
}) {
  const tick = Math.round(dimension * 0.13);
  const needleHalf = Math.round(dimension * 0.12);
  const needleHeight = Math.round(dimension * 0.27);
  const spoke = { position: "absolute", backgroundColor: ink } as const;
  const vertical = { ...spoke, width: 1, height: tick };
  const horizontal = { ...spoke, width: tick, height: 1 };
  const needle = {
    width: 0,
    height: 0,
    borderLeftWidth: needleHalf,
    borderRightWidth: needleHalf,
    borderColor: "transparent",
  } as const;
  return (
    <View
      style={{
        width: dimension,
        height: dimension,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: dimension,
        borderWidth: 1,
        borderColor: ink,
      }}
    >
      <View style={[vertical, { top: 0 }]} />
      <View style={[vertical, { bottom: 0 }]} />
      <View style={[horizontal, { left: 0 }]} />
      <View style={[horizontal, { right: 0 }]} />
      <Animated.View style={[{ alignItems: "center" }, needleStyle]}>
        <View
          style={[
            needle,
            { borderBottomWidth: needleHeight, borderBottomColor: ink },
          ]}
        />
        <View
          style={[
            needle,
            {
              borderTopWidth: needleHeight,
              borderTopColor: tailColor,
              opacity: 0.56,
            },
          ]}
        />
      </Animated.View>
    </View>
  );
}
