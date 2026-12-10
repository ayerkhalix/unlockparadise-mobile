import { useEffect, useRef } from "react";
import { useAudioPlayer } from "expo-audio";
import { StatusBar } from "expo-status-bar";
import { AppState, StyleSheet } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { brand } from "@/theme";

import { PalmLockMark } from "./palm-lock-mark";

import { playUnlockSound, prepareUnlockAudio } from "./unlock-audio";

const unlockTrack = require("../../../assets/brand/unlock.wav");
const releaseDuration = 660;
const openHold = 260;
const fadeDuration = 240;
// Peak of the first latch in the mixed WAV.
const latch = 345 / releaseDuration;

export function LaunchUnlock({
  ready,
  onFinish,
  onPainted,
}: {
  ready: boolean;
  onFinish: () => void;
  onPainted: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const player = useAudioPlayer(unlockTrack);
  const canPlaySound = useRef(false);
  const progress = useSharedValue(0);
  const dissolve = useSharedValue(0);
  const overlay = useAnimatedStyle(() => ({ opacity: 1 - dissolve.get() }));
  useEffect(() => {
    if (reduceMotion) return;
    let mounted = true;
    void prepareUnlockAudio().then((ready) => {
      if (mounted) canPlaySound.current = ready;
    });
    return () => {
      mounted = false;
    };
  }, [reduceMotion]);

  useEffect(() => {
    if (!ready) return;
    let started = false;
    function begin() {
      if (
        started ||
        AppState.currentState === "background" ||
        AppState.currentState === "inactive"
      )
        return;
      started = true;
      if (!reduceMotion && canPlaySound.current) playUnlockSound(player);
      progress.set(
        reduceMotion
          ? 1
          : withTiming(1, {
              duration: releaseDuration,
              easing: Easing.linear,
              reduceMotion: ReduceMotion.System,
            }),
      );
      dissolve.set(
        withDelay(
          reduceMotion ? 0 : releaseDuration + openHold,
          withTiming(
            1,
            {
              duration: reduceMotion ? 130 : fadeDuration,
              easing: Easing.out(Easing.cubic),
              reduceMotion: ReduceMotion.System,
            },
            (finished) => {
              if (finished) scheduleOnRN(onFinish);
            },
          ),
        ),
      );
    }
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") begin();
      if (state === "background" && started) {
        player.pause();
        onFinish();
      }
    });
    begin();
    return () => {
      listener.remove();
      cancelAnimation(progress);
      cancelAnimation(dissolve);
    };
  }, [dissolve, onFinish, player, progress, ready, reduceMotion]);

  return (
    <Animated.View
      pointerEvents="auto"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.surface, overlay]}
    >
      <StatusBar style="light" />
      <PalmLockMark
        progress={progress}
        releaseAt={latch}
        onPainted={onPainted}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  surface: {
    backgroundColor: brand.launcherTeal,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
});
