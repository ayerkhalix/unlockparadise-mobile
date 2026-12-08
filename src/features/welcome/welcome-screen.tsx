import { Image } from "expo-image";
import { router, useFocusEffect, useIsFocused } from "expo-router";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  BackHandler,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { BrandWordmark } from "@/components/brand-wordmark";
import { EditorialTitle } from "@/components/editorial-title";
import { portfolioVisitPrompt } from "@/components/feature-help";
import { useReducedLoadingMotion } from "@/lib/loading-motion";
import { emptyWelcome, lastWelcomeSlide } from "@/lib/startup/intent";
import {
  LaunchInProgress,
  WelcomeSurfaceReady,
} from "@/lib/startup/map-surface";
import {
  nextWelcome,
  readBounded,
  welcomePending,
  type WelcomeAction,
} from "@/lib/startup/welcome-state";
import { useWelcome, welcomeStore } from "@/lib/startup/welcome-store";
import { radius, spacing, useAppTheme } from "@/theme";
import { WelcomeArt } from "./welcome-art";
import { WelcomeFinale } from "./welcome-finale";
import { loadWelcomeImages, type WelcomeImages } from "./welcome-samples";
import {
  captionEnter,
  sceneEnter,
  sceneExit,
  titleEnter,
} from "./welcome-motion";

const slides = [
  {
    title: "Choose an Area",
    description: "Each point you see on the map is considered as an “Area”.",
  },
  {
    title: "Map Experience",
    description:
      "Discover places more easily with our categorized destinations.",
  },
  {
    title: "Itinerary Planner",
    description:
      "Choose multiple destinations in an area and plan the most convenient route to visit them.",
  },
  {
    title: "Bucketlist",
    description: "Add destinations to your bucketlist for future reference.",
  },
  {
    title: "Portfolio",
    description: portfolioVisitPrompt,
  },
  {
    title: "Travel Leaderboard",
    description:
      "Unlock destinations, earn points, rise through the ranks, and receive rewards.",
  },
  {
    title: "No time to waste!",
    description: "Start unlocking the side of Palawan they don’t tell you.",
  },
] as const;

export function WelcomeScreen({ replay = false }: { replay?: boolean }) {
  const state = useWelcome();
  const markWelcomeSurface = useContext(WelcomeSurfaceReady);
  const launching = useContext(LaunchInProgress);
  const reduced = useReducedLoadingMotion();
  const focused = useIsFocused();
  const animate = !reduced && !launching && focused;
  // Android loadAsync can reuse a disk entry after drawable IDs change.
  // The mounted image views decode these bundled resources with memory caching.
  const prepareScenes = animate && Platform.OS !== "android";
  const [sample, setSample] = useState(emptyWelcome);
  const [unlocking, setUnlocking] = useState(false);
  const unlockingRef = useRef(false);
  const { colors, typography } = useAppTheme();
  const { height, width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const record = replay ? sample : (state.record ?? emptyWelcome);
  const step = record.slide;
  const slide = slides[step];
  const finale = step === lastWelcomeSlide;
  const preload = useRef<{
    step: number;
    request: Promise<WelcomeImages>;
  } | null>(null);
  const currentAction = useRef(0);
  const [prepared, setPrepared] = useState<
    Partial<Record<number, WelcomeImages>>
  >({});
  const wide = width >= 720 && width > height && fontScale < 1.5;
  const compact = height < 720 || fontScale >= 1.4;
  const artHeight = Math.min(
    wide ? 390 : 430,
    Math.max(
      step === 1 ? 290 : compact ? 172 : 245,
      height * (wide ? 0.61 : compact ? 0.32 : 0.42),
    ),
  );

  useEffect(() => {
    if (focused && !replay) welcomeStore.enter();
  }, [focused, replay]);

  useEffect(() => {
    if (!replay || !focused || welcomePending(sample)) return;
    if (router.canGoBack()) router.back();
    else router.replace("/help");
  }, [focused, replay, sample]);

  const prepare = useCallback((target: number) => {
    if (preload.current?.step === target) return preload.current.request;
    const request = loadWelcomeImages(target);
    preload.current = { step: target, request };
    return request;
  }, []);

  useEffect(() => {
    if (prepareScenes && step < lastWelcomeSlide) void prepare(step + 1);
  }, [prepareScenes, prepare, step]);

  useFocusEffect(
    useCallback(
      () => () => {
        currentAction.current++;
      },
      [],
    ),
  );

  const commit = useCallback(
    (action: WelcomeAction) => {
      if (launching) return;
      if (!replay) {
        welcomeStore.advance(step, action);
        return;
      }
      setSample((current) =>
        current.slide === step ? nextWelcome(current, action) : current,
      );
    },
    [launching, replay, step],
  );

  const finishUnlock = useCallback(() => {
    if (!unlockingRef.current) return;
    unlockingRef.current = false;
    setUnlocking(false);
    commit("continue");
  }, [commit]);

  const act = useCallback(
    (action: WelcomeAction) => {
      const revision = ++currentAction.current;
      if (launching) return;
      if (finale && action === "continue" && animate) {
        if (!unlockingRef.current) {
          unlockingRef.current = true;
          setUnlocking(true);
        }
        return;
      }
      unlockingRef.current = false;
      setUnlocking(false);
      const target = nextWelcome(record, action).slide;
      if (!prepareScenes || target === step) {
        commit(action);
        return;
      }

      void readBounded(() => prepare(target), 280).then((images) => {
        if (revision !== currentAction.current) return;
        if (!images) {
          commit(action);
          return;
        }
        setPrepared((current) => ({ [step]: current[step], [target]: images }));
        // Warm the incoming scene before the external store changes the page.
        requestAnimationFrame(() => {
          if (revision === currentAction.current) commit(action);
        });
      });
    },
    [animate, commit, finale, launching, prepare, prepareScenes, record, step],
  );

  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener("hardwareBackPress", () => {
        act("previous");
        return true;
      });
      return () => back.remove();
    }, [act]),
  );

  return (
    <View
      onAccessibilityEscape={() => act("previous")}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View
        style={[
          styles.frame,
          {
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
            paddingTop: insets.top + spacing.sm,
            paddingLeft: insets.left + spacing.page,
            paddingRight: insets.right + spacing.page,
          },
        ]}
      >
        <Image
          source={require("../../../assets/brand/mark.png")}
          cachePolicy="memory"
          style={{ width: 34, height: 34, borderRadius: 10 }}
        />
        <BrandWordmark
          width={width - insets.left - insets.right - 150}
          color={colors.text}
          showTagline={false}
        />
        <Action
          label="Skip"
          variant="quiet"
          style={{ paddingHorizontal: spacing.md }}
          onPress={() => act("skip")}
        />
      </View>

      <View style={styles.stage}>
        <Animated.View
          key={step}
          collapsable={false}
          entering={animate ? sceneEnter : undefined}
          exiting={animate ? sceneExit : undefined}
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.background },
          ]}
        >
          <ScrollView
            contentInsetAdjustmentBehavior="never"
            style={{ flex: 1 }}
            contentContainerStyle={[
              styles.frame,
              {
                flexGrow: 1,
                justifyContent: "center",
                paddingLeft: insets.left + spacing.page,
                paddingRight: insets.right + spacing.page,
                paddingVertical: spacing.lg,
                gap: spacing.lg,
                flexDirection: wide ? "row" : "column",
                alignItems: wide ? "center" : "stretch",
              },
            ]}
          >
            <View style={{ flex: wide ? 1.15 : undefined }}>
              {finale ? (
                <WelcomeFinale
                  height={artHeight}
                  active={unlocking}
                  onFinish={finishUnlock}
                  onPainted={
                    !replay && launching ? markWelcomeSurface : undefined
                  }
                />
              ) : (
                <WelcomeArt
                  step={step}
                  height={artHeight}
                  animate={animate}
                  images={prepared[step]}
                  onPainted={
                    !replay && launching ? markWelcomeSurface : undefined
                  }
                />
              )}
            </View>
            <View style={{ flex: wide ? 0.85 : undefined, gap: spacing.sm }}>
              <Animated.View entering={animate ? titleEnter : undefined}>
                <EditorialTitle
                  accessibilityRole="header"
                  size="display"
                  textBreakStrategy="balanced"
                  lineBreakStrategyIOS="push-out"
                >
                  {slide.title}
                </EditorialTitle>
              </Animated.View>
              <Animated.View entering={animate ? captionEnter : undefined}>
                <Text
                  textBreakStrategy={finale ? "balanced" : undefined}
                  lineBreakStrategyIOS={finale ? "push-out" : undefined}
                  style={{ ...typography.body, color: colors.muted }}
                >
                  {slide.description}
                </Text>
              </Animated.View>
            </View>
          </ScrollView>
        </Animated.View>
      </View>

      <View
        style={[
          styles.frame,
          {
            paddingLeft: insets.left + spacing.page,
            paddingRight: insets.right + spacing.page,
            paddingTop: spacing.sm,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            gap: spacing.md,
          },
        ]}
      >
        <View
          accessible
          accessibilityLabel={`Step ${step + 1} of ${slides.length}`}
          accessibilityLiveRegion="polite"
          style={{ flexDirection: "row", gap: spacing.xs }}
        >
          {slides.map((item, index) => (
            <ProgressSegment
              key={item.title}
              index={index}
              step={step}
              animate={animate}
            />
          ))}
        </View>
        <View
          style={{ flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" }}
        >
          {step > 0 && (
            <Action
              label="Back"
              variant="secondary"
              onPress={() => act("previous")}
            />
          )}
          <Action
            label={finale ? "Start unlocking" : "Continue"}
            busy={unlocking}
            style={{ flexGrow: 1 }}
            trailingIcon="arrow"
            onPress={() => act("continue")}
          />
        </View>
      </View>
    </View>
  );
}

function ProgressSegment({
  index,
  step,
  animate,
}: {
  index: number;
  step: number;
  animate: boolean;
}) {
  const { colors } = useAppTheme();
  const fill = useAnimatedStyle(() => ({
    opacity: withTiming(index === step ? 1 : index < step ? 0.36 : 0, {
      duration: animate ? 320 : 0,
      easing: Easing.out(Easing.cubic),
    }),
  }));
  return (
    <View
      style={[
        styles.segment,
        { flex: 1, height: 4, backgroundColor: colors.line },
      ]}
    >
      <Animated.View
        style={[
          styles.segment,
          { flex: 1, backgroundColor: colors.accent },
          fill,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: "100%", maxWidth: 1040, alignSelf: "center" },
  stage: { flex: 1, overflow: "hidden" },
  segment: { borderRadius: radius.pill },
});
