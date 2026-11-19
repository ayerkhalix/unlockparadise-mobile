import { Image } from "expo-image";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { type CSSAnimationKeyframes } from "react-native-reanimated";
import type { TravelerBadgeKind } from "@/lib/traveler-theme";

function drift(
  x: number,
  y: number,
  opacity: number,
): CSSAnimationKeyframes<ViewStyle> {
  return {
    from: { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }] },
    "42%": { opacity },
    to: { opacity: 0, transform: [{ translateX: x }, { translateY: y }] },
  };
}

type MotionLayer = {
  source: number;
  duration: number;
  delay?: number;
  keyframes: CSSAnimationKeyframes<ViewStyle>;
};

const scenes: Record<
  TravelerBadgeKind,
  { source: number; motion?: readonly MotionLayer[] }
> = {
  beach: {
    source: require("../../../assets/traveler/scenes/beach.svg"),
    motion: [
      {
        source: require("../../../assets/traveler/scenes/motion/surf.svg"),
        duration: 2100,
        keyframes: drift(2, 6, 0.88),
      },
    ],
  },
  river: {
    source: require("../../../assets/traveler/scenes/river.svg"),
    motion: [
      {
        source: require("../../../assets/traveler/scenes/motion/falls.svg"),
        duration: 1150,
        keyframes: drift(-3, 12, 1),
      },
      {
        source: require("../../../assets/traveler/scenes/motion/pool.svg"),
        duration: 1700,
        delay: 450,
        keyframes: drift(0, 4, 0.72),
      },
    ],
  },
  mountain: {
    source: require("../../../assets/traveler/scenes/mountain.svg"),
    motion: [
      {
        source: require("../../../assets/traveler/scenes/motion/haze.svg"),
        duration: 2700,
        keyframes: drift(14, -2, 0.62),
      },
    ],
  },
  culture: {
    source: require("../../../assets/traveler/scenes/culture.svg"),
    motion: [
      {
        source: require("../../../assets/traveler/scenes/motion/lantern.svg"),
        duration: 2100,
        keyframes: drift(0, 0, 0.72),
      },
    ],
  },
  food: {
    source: require("../../../assets/traveler/scenes/food.svg"),
    motion: [
      {
        source: require("../../../assets/traveler/scenes/motion/food-heat.svg"),
        duration: 2750,
        keyframes: drift(-8, -8, 0.78),
      },
    ],
  },
  coffee: {
    source: require("../../../assets/traveler/scenes/coffee.svg"),
    motion: [
      {
        source: require("../../../assets/traveler/scenes/motion/steam.svg"),
        duration: 2350,
        keyframes: drift(3, -12, 0.85),
      },
    ],
  },
  wildcard: {
    source: require("../../../assets/traveler/scenes/wildcard.svg"),
    motion: [
      {
        source: require("../../../assets/traveler/scenes/motion/wildcard-falls.svg"),
        duration: 1200,
        keyframes: drift(-2, 7, 0.91),
      },
      {
        source: require("../../../assets/traveler/scenes/motion/wildcard-lagoon.svg"),
        duration: 2200,
        delay: 180,
        keyframes: drift(-3, 5, 0.82),
      },
    ],
  },
  neutral: { source: require("../../../assets/traveler/scenes/neutral.svg") },
};

const bottomRight = { left: "100%", top: "100%" } as const;

export function TravelerVectorScene({
  kind,
  animate = false,
  style,
}: {
  kind: TravelerBadgeKind;
  animate?: boolean;
  style: StyleProp<ViewStyle>;
}) {
  const scene = scenes[kind];

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={style}
    >
      <Image
        source={scene.source}
        contentFit="contain"
        contentPosition={bottomRight}
        style={StyleSheet.absoluteFill}
      />
      {animate &&
        scene.motion?.map((layer) => (
          <Animated.View
            key={`${kind}:${layer.source}`}
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: 0,
                animationName: layer.keyframes,
                animationDuration: layer.duration,
                animationDelay: layer.delay ?? 0,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: 2,
              },
            ]}
          >
            <Image
              source={layer.source}
              contentFit="contain"
              contentPosition={bottomRight}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        ))}
    </View>
  );
}
