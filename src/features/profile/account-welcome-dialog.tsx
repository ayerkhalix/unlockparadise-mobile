import { useContext, useEffect, useState } from "react";
import { useAudioPlayer } from "expo-audio";
import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { AppState, StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Action } from "@/components/action";
import { BrandedWindow, WindowDismiss } from "@/components/branded-window";
import { EditorialTitle } from "@/components/editorial-title";
import { ExplorerPlusBadge } from "@/components/explorer-plus-badge";
import { easeThrough, PalmLockMark } from "@/features/welcome/palm-lock-mark";
import {
  playUnlockSound,
  prepareUnlockAudio,
} from "@/features/welcome/unlock-audio";
import { useReducedLoadingMotion } from "@/lib/loading-motion";
import { brand, palette, radius, spacing, useAppTheme } from "@/theme";
import type { AccountWelcomeKind } from "./account-welcome-state";

const unlockTrack = require("../../../assets/brand/unlock.wav");
const unlockDuration = 800;
const latchAt = 345 / unlockDuration;
const medallionSize = 112;
const contourLines = Array.from({ length: 7 }, (_, index) => ({
  top: index * 9,
  right: index * 13,
  bottom: index * 8,
  left: index * 10,
}));

function unlockHaptic() {
  if (AppState.currentState === "active")
    void impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
}

function WelcomeReveal({ plus }: { plus: boolean }) {
  const dismiss = useContext(WindowDismiss);
  const { colors, typography } = useAppTheme();
  const reduced = useReducedLoadingMotion();
  const player = useAudioPlayer(plus ? unlockTrack : null);
  const [revealed, setRevealed] = useState(reduced);
  const progress = useSharedValue(reduced ? 1 : 0);
  const canContinue = !plus || revealed || reduced;

  const emblem = useAnimatedStyle(() => {
    const arrival = easeThrough(progress.get(), 0, plus ? 0.37 : 0.62);
    return {
      opacity: 0.68 + arrival * 0.32,
      transform: [{ scale: 0.91 + arrival * 0.09 }],
    };
  });
  const halo = useAnimatedStyle(() => {
    const time = progress.get();
    const pulse = easeThrough(time, latchAt, 0.96);
    return {
      opacity: 0.72 * easeThrough(time, latchAt, 0.56) * (1 - pulse),
      transform: [{ scale: 0.95 + pulse * 0.28 }],
    };
  });
  const sheen = useAnimatedStyle(() => {
    const time = progress.get();
    const sweep = easeThrough(time, latchAt, 0.88);
    return {
      opacity: easeThrough(time, latchAt, 0.57) * (1 - sweep),
      transform: [{ translateX: (sweep - 0.5) * 192 }, { rotate: "26deg" }],
    };
  });
  const message = useAnimatedStyle(() => {
    const arrival = easeThrough(progress.get(), plus ? 0.5 : 0.04, 0.86);
    return {
      opacity: plus ? arrival : 0.7 + 0.3 * arrival,
      transform: [{ translateY: (1 - arrival) * 6 }],
    };
  });
  const button = useAnimatedStyle(() => {
    const arrival = easeThrough(progress.get(), plus ? 0.61 : 0.19, 1);
    return {
      opacity: plus ? arrival : 0.7 + arrival * 0.3,
      transform: [{ translateY: (1 - arrival) * 5 }],
    };
  });
  useAnimatedReaction(
    () => {
      const time = progress.get();
      return plus && !reduced && time >= latchAt && time < 1;
    },
    (released, previous) => {
      if (released && previous === false) scheduleOnRN(unlockHaptic);
    },
  );

  useEffect(() => {
    if (revealed || reduced) {
      progress.set(1);
      if (revealed) return;
      const frame = requestAnimationFrame(() => setRevealed(true));
      return () => cancelAnimationFrame(frame);
    }

    let mounted = true;
    const audioReady = plus ? prepareUnlockAudio() : undefined;
    const start = setTimeout(() => {
      progress.set(
        withTiming(
          1,
          { duration: plus ? unlockDuration : 430, easing: Easing.linear },
          (finished) => {
            if (finished) scheduleOnRN(setRevealed, true);
          },
        ),
      );
      void audioReady?.then((ready) => {
        if (mounted && ready && AppState.currentState === "active") {
          player.volume = 0.5;
          playUnlockSound(player);
        }
      });
    }, 65);
    return () => {
      mounted = false;
      clearTimeout(start);
      cancelAnimation(progress);
      if (plus) player.pause();
    };
  }, [player, plus, progress, reduced, revealed]);

  const rule = {
    backgroundImage: `linear-gradient(90deg, transparent 0%, ${colors.accent} 100%)`,
  };

  return (
    <>
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.emblem, emblem]}
      >
        {plus ? (
          <View style={styles.medallion}>
            <Animated.View style={[styles.halo, halo]} />
            <View style={styles.medallionFace}>
              <Animated.View style={[styles.sheen, sheen]} />
            </View>
            <PalmLockMark
              progress={progress}
              releaseAt={latchAt}
              size={medallionSize}
            />
          </View>
        ) : (
          <>
            <View style={[styles.rule, rule]} />
            <PalmLockMark
              progress={progress}
              releaseAt={0.08}
              tintColor={colors.accent}
              size={66}
            />
            <View style={[styles.rule, rule, styles.reverseRule]} />
          </>
        )}
      </Animated.View>
      <Animated.View
        accessibilityElementsHidden={!canContinue}
        importantForAccessibility={canContinue ? "auto" : "no-hide-descendants"}
        style={[styles.message, message]}
      >
        <EditorialTitle
          accessibilityRole="header"
          size="display"
          style={styles.title}
        >
          {plus ? "Explorer+ unlocked!" : "Welcome, Explorer!"}
        </EditorialTitle>
        {plus && <View style={styles.divider} />}
        <Text
          style={[typography.body, styles.description, { color: colors.muted }]}
        >
          {plus
            ? "You can now explore every destination, add places to your Bucketlist, and plan your Palawan trip."
            : "Your account is ready. Pick an area on the map to find your first destination."}
        </Text>
      </Animated.View>
      <Animated.View
        pointerEvents={canContinue ? "auto" : "none"}
        accessibilityElementsHidden={!canContinue}
        importantForAccessibility={canContinue ? "auto" : "no-hide-descendants"}
        style={[styles.actions, button]}
      >
        <Action
          label="Explore the map"
          nativeTouch
          style={[styles.action, plus && styles.goldOutline]}
          onPress={() => dismiss()}
        />
      </Animated.View>
    </>
  );
}

export function AccountWelcomeDialog({
  kind,
  onClose,
}: {
  kind: AccountWelcomeKind;
  onClose: () => void;
}) {
  const { colors, scheme } = useAppTheme();
  const dark = scheme === "dark";
  const plus = kind === "plus";
  const accent = plus ? brand.explorerPlus : colors.accent;
  const contourColor = `${accent}${dark ? "35" : "2b"}`;
  const surfaceEdge = dark ? colors.raised : colors.background;
  const surfaceFinish = dark ? colors.background : colors.raised;
  const paper = `linear-gradient(150deg, ${surfaceEdge} 0%, ${colors.surface} 48%, ${surfaceFinish} ${dark ? 100 : 150}%)`;

  return (
    <BrandedWindow
      onClose={onClose}
      presentation={{
        panelStyle: [
          styles.panel,
          { borderColor: dark ? colors.line : colors.surface },
        ],
        headerLeading: (
          <ExplorerPlusBadge
            free={!plus}
            style={[
              styles.tier,
              plus && {
                backgroundColor: dark ? colors.surface : `${brand.goldWash}80`,
              },
            ]}
          />
        ),
        closeStyle: {
          backgroundColor: colors.surface,
          borderColor: plus ? accent : colors.line,
          borderWidth: 1,
        },
        background: (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.paper, { backgroundImage: paper }]}
          >
            <View style={styles.contours}>
              {contourLines.map((inset) => (
                <View
                  key={inset.top}
                  style={[styles.contour, inset, { borderColor: contourColor }]}
                />
              ))}
            </View>
          </View>
        ),
      }}
    >
      <WelcomeReveal plus={plus} />
    </BrandedWindow>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingHorizontal: spacing.page,
    paddingTop: spacing.md,
    paddingBottom: spacing.page,
    borderRadius: 28,
    borderWidth: 1,
  },
  paper: {
    ...StyleSheet.absoluteFill,
    borderRadius: 27,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  contours: {
    position: "absolute",
    top: -104,
    right: -106,
    width: 265,
    height: 214,
    transform: [{ rotate: "39deg" }],
  },
  contour: {
    position: "absolute",
    borderWidth: 1,
    borderTopLeftRadius: 96,
    borderTopRightRadius: 84,
    borderBottomLeftRadius: 122,
    borderBottomRightRadius: 38,
  },
  tier: {
    alignSelf: "center",
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    fontSize: 12,
    lineHeight: 17,
  },
  emblem: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  rule: { width: 44, height: 1, opacity: 0.65 },
  reverseRule: { transform: [{ scaleX: -1 }] },
  medallion: {
    width: medallionSize,
    height: medallionSize,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.dark.background,
    boxShadow: `0px 7px 15px ${palette.dark.background}33`,
  },
  medallionFace: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: brand.explorerPlus,
    backgroundImage: `linear-gradient(145deg, ${palette.light.accent} 0%, ${palette.dark.surface} 53%, ${palette.dark.background} 100%)`,
  },
  halo: {
    ...StyleSheet.absoluteFill,
    borderWidth: 1.5,
    borderColor: brand.explorerPlus,
    borderRadius: radius.pill,
  },
  sheen: {
    position: "absolute",
    width: 54,
    height: 150,
    top: -19,
    left: 29,
    backgroundImage: `linear-gradient(90deg, transparent 0%, ${brand.goldWash}5c 52%, transparent 100%)`,
  },
  message: { alignItems: "center", gap: spacing.sm },
  title: { textAlign: "center" },
  divider: {
    height: 1,
    width: 36,
    opacity: 0.8,
    backgroundColor: brand.explorerPlus,
  },
  description: { textAlign: "center", maxWidth: 308 },
  actions: { marginTop: spacing.md },
  action: {
    minHeight: 52,
    borderRadius: radius.pill,
  },
  goldOutline: {
    borderWidth: 1,
    borderColor: brand.explorerPlus,
  },
});
