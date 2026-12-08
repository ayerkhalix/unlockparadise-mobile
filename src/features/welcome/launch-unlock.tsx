import { useEffect, useRef } from "react";
import { useAudioPlayer } from "expo-audio";
import { StatusBar } from "expo-status-bar";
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
import { brand } from "@/theme";

import { easeThrough, PalmLockMark } from "./palm-lock-mark";

import { playUnlockSound, prepareUnlockAudio } from "./unlock-audio";

const unlockTrack = require("../../../assets/brand/unlock.wav");
const releaseDuration = 740;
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
  // The shackle and the dissolve overlap on one timeline. Keep the mark fixed
  // in size and position so the reveal has one focal point.
  const mark = useAnimatedStyle(() => ({
    opacity: 1 - easeThrough(progress.get(), latch + 0.08, 0.96),
  }));
  const veil = useAnimatedStyle(() => ({
    opacity: 1 - easeThrough(progress.get(), latch + 0.02, 1),
  }));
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
        withTiming(
          1,
          {
            duration: reduceMotion ? 130 : releaseDuration,
            easing: Easing.linear,
            reduceMotion: ReduceMotion.System,
          },
          (finished) => {
            if (finished) scheduleOnRN(onFinish);
          },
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
    };
  }, [onFinish, player, progress, ready, reduceMotion]);

  return (
    <View
      pointerEvents="auto"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.surface]}
    >
      <StatusBar style="light" />
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: brand.launcherTeal },
          veil,
        ]}
      />
      <Animated.View style={mark}>
        <PalmLockMark
          progress={progress}
          releaseAt={latch}
          onPainted={onPainted}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
});
