import { useEffect, useRef } from "react";
import { useAudioPlayer } from "expo-audio";
import { Image } from "expo-image";
import { AppState, StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { brand, radius } from "@/theme";
import { easeThrough, PalmLockMark } from "./palm-lock-mark";

import { playUnlockSound, prepareUnlockAudio } from "./unlock-audio";

const iconGradient = require("../../../assets/brand/app-icon-background.png");

const unlockSound = require("../../../assets/brand/tour-unlock.wav");
const releaseDuration = 1480;
// The reveal chime peaks as the shackle opens.
const latch = 420 / releaseDuration;
const compassMarks = [
  [0.0, -0.48, 6],
  [0.33, -0.33, 4],
  [0.48, 0.0, 6],
  [0.33, 0.33, 4],
  [0.0, 0.48, 6],
  [-0.33, 0.33, 4],
  [-0.48, 0.0, 6],
  [-0.33, -0.33, 4],
] as const;

export function WelcomeFinale({
  height,
  active,
  onPainted,
  onFinish,
}: {
  height: number;
  active: boolean;
  onPainted?: () => void;
  onFinish: () => void;
}) {
  const player = useAudioPlayer(unlockSound);
  const reduceMotion = useReducedMotion();
  const audioReady = useRef(false);
  const progress = useSharedValue(0);
  const scale = Math.min(270, height * 0.93);
  const shake = useAnimatedStyle(() => {
    const t = progress.get();
    const build =
      easeThrough(t, 0.035, latch * 0.64) *
      (1 - easeThrough(t, latch * 0.77, latch));
    const rotation = 4.5 * Math.sin(t * 56) * build;
    const lift = easeThrough(t, latch, 0.68) - easeThrough(t, 0.72, 0.96);
    return {
      transform: [{ rotate: `${rotation}deg` }, { translateY: -5 * lift }],
    };
  });
  const ripple = useAnimatedStyle(() => {
    const t = progress.get();
    const out = easeThrough(t, latch, 1);
    return {
      opacity: 0.68 * easeThrough(t, latch, 0.59) * (1 - out),
      transform: [{ scale: 0.72 + 0.35 * out }],
    };
  });
  const marks = useAnimatedStyle(() => {
    const t = progress.get();
    const build = easeThrough(t, 0.1, latch);
    const out = easeThrough(t, latch, 1);
    return {
      opacity: 0.4 + 0.5 * build * (1 - out),
      transform: [{ rotate: `${-7 + 7 * build + 4 * out}deg` }],
    };
  });

  useEffect(() => {
    if (reduceMotion) return;
    let mounted = true;
    void prepareUnlockAudio().then((ready) => {
      if (mounted) audioReady.current = ready;
    });
    return () => {
      mounted = false;
    };
  }, [reduceMotion]);

  useEffect(() => {
    // Keep the open mark visible while the departing tour page fades.
    if (!active) return;
    if (
      !reduceMotion &&
      audioReady.current &&
      AppState.currentState === "active"
    ) {
      playUnlockSound(player);
    }
    progress.set(
      withTiming(
        1,
        {
          duration: releaseDuration,
          easing: Easing.linear,
          reduceMotion: ReduceMotion.System,
        },
        (finished) => {
          if (finished) scheduleOnRN(onFinish);
        },
      ),
    );
    const appState = AppState.addEventListener("change", (state) => {
      if (state !== "active") player.pause();
    });
    return () => {
      appState.remove();
      cancelAnimation(progress);
      player.pause();
    };
  }, [active, onFinish, player, progress, reduceMotion]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.stage, { height }]}
    >
      <Image
        source={iconGradient}
        style={StyleSheet.absoluteFill}
        cachePolicy="memory"
        contentFit="cover"
        accessible={false}
      />
      <View style={[styles.ring, { width: scale, height: scale }]} />
      <View
        style={[styles.ring, { width: scale * 0.78, height: scale * 0.78 }]}
      />
      <Animated.View
        style={[
          styles.ring,
          {
            width: scale,
            height: scale,
            borderColor: "#ffe6b3",
            borderWidth: 2,
          },
          ripple,
        ]}
      />
      <Animated.View
        style={[styles.field, { width: scale, height: scale }, marks]}
      >
        {compassMarks.map(([x, y, size]) => (
          <View
            key={`${x}/${y}`}
            style={[
              styles.mark,
              {
                left: (0.5 + x) * scale - size / 2,
                top: (0.5 + y) * scale - size / 2,
                width: size,
                height: size,
                backgroundColor: size === 6 ? "#fff0c1" : "#b8eee7",
              },
            ]}
          />
        ))}
      </Animated.View>
      <Animated.View style={shake}>
        <PalmLockMark
          size={scale * 0.92}
          progress={progress}
          releaseAt={latch}
          onPainted={onPainted}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sheet,
    overflow: "hidden",
    backgroundColor: brand.launcherTeal,
  },
  ring: {
    position: "absolute",
    borderRadius: radius.pill,
    borderColor: "rgba(222, 255, 245, 0.30)",
    borderWidth: StyleSheet.hairlineWidth,
  },
  field: { position: "absolute" },
  mark: {
    position: "absolute",
    borderRadius: 1,
    transform: [{ rotate: "45deg" }],
  },
});
