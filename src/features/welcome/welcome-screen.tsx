import { Image } from "expo-image";
import { router, useFocusEffect, useIsFocused } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  BackHandler,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { emptyWelcome } from "@/lib/startup/intent";
import {
  nextWelcome,
  welcomePending,
  type WelcomeAction,
} from "@/lib/startup/welcome-state";
import { useWelcome, welcomeStore } from "@/lib/startup/welcome-store";
import { radius, spacing, useAppTheme } from "@/theme";
import { WelcomeArt } from "./welcome-art";

const slides = [
  {
    section: "Discover",
    title: "Paradise is closer than you think.",
    description:
      "Find island shores, forest trails, and small stops worth the detour.",
  },
  {
    section: "Explore",
    title: "Explore Palawan your way.",
    description:
      "Choose an area, browse what’s nearby, and open a destination preview.",
  },
  {
    section: "Plan",
    title: "Make every journey yours.",
    description:
      "With Explorer+, save places and build an itinerary one day at a time.",
  },
] as const;

export function WelcomeScreen({ replay = false }: { replay?: boolean }) {
  const state = useWelcome();
  const [sample, setSample] = useState(emptyWelcome);
  const focused = useIsFocused();
  const { colors, typography } = useAppTheme();
  const { height, width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { reduceMotion, screenReader } = useAccessibilityPreferences();
  const record = replay ? sample : (state.record ?? emptyWelcome);
  const step = record.slide;
  const slide = slides[step];
  const wide = width >= 720 && width > height && fontScale < 1.5;
  const compact = height < 720 || fontScale >= 1.4;
  const artHeight = Math.min(
    wide ? 390 : 430,
    Math.max(
      compact ? (step === 2 ? 148 : 128) : 245,
      height * (wide ? 0.61 : compact ? 0.29 : 0.43),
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

  const act = useCallback(
    (action: WelcomeAction) => {
      if (!replay) {
        welcomeStore.advance(step, action);
        return;
      }
      setSample((current) =>
        current.slide === step ? nextWelcome(current, action) : current,
      );
    },
    [replay, step],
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

  const swipe = Gesture.Pan()
    .enabled(!screenReader)
    .activeOffsetX([-26, 26])
    .failOffsetY([-16, 16])
    .onEnd(({ translationX, velocityX }) => {
      const distance = translationX + velocityX * 0.08;
      if (distance < -70 && step < 2) scheduleOnRN(act, "continue");
      if (distance > 70 && step > 0) scheduleOnRN(act, "previous");
    });

  return (
    <View
      onAccessibilityEscape={() => act("previous")}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View
        style={{
          width: "100%",
          maxWidth: 1040,
          alignSelf: "center",
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          paddingTop: insets.top + spacing.sm,
          paddingHorizontal: spacing.page,
        }}
      >
        <Image
          source={require("../../../assets/brand/mark.png")}
          style={{ width: 34, height: 34, borderRadius: 10 }}
        />
        <EditorialTitle size="card" style={{ flex: 1 }}>
          Unlock Paradise
        </EditorialTitle>
        <Action
          label="Skip"
          variant="quiet"
          style={{ paddingHorizontal: spacing.md }}
          onPress={() => act("skip")}
        />
      </View>
      <GestureDetector gesture={swipe}>
        <ScrollView
          style={{ flex: 1 }}
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: wide ? "center" : "flex-start",
            width: "100%",
            maxWidth: 1040,
            alignSelf: "center",
            padding: spacing.page,
            gap: spacing.lg,
            flexDirection: wide ? "row" : "column",
            alignItems: wide ? "center" : "stretch",
          }}
        >
          <View style={{ flex: wide ? 1.15 : undefined }}>
            <WelcomeArt
              key={step}
              step={step}
              height={artHeight}
              focused={focused}
              reduceMotion={reduceMotion}
            />
          </View>
          <Animated.View
            key={step}
            entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)}
            style={{ flex: wide ? 0.85 : undefined, gap: spacing.sm }}
          >
            <Text style={{ ...typography.label, color: colors.accent }}>
              {slide.section}
            </Text>
            <EditorialTitle
              accessibilityRole="header"
              size="display"
              textBreakStrategy="balanced"
              lineBreakStrategyIOS="push-out"
            >
              {slide.title}
            </EditorialTitle>
            <Text style={{ ...typography.body, color: colors.muted }}>
              {slide.description}
            </Text>
          </Animated.View>
        </ScrollView>
      </GestureDetector>
      <View
        style={{
          width: "100%",
          maxWidth: 1040,
          alignSelf: "center",
          paddingHorizontal: spacing.page,
          paddingTop: spacing.sm,
          paddingBottom: Math.max(insets.bottom, spacing.md),
          gap: spacing.md,
        }}
      >
        <View
          accessible
          accessibilityLabel={`Step ${step + 1} of ${slides.length}`}
          accessibilityLiveRegion="polite"
          style={{
            flexDirection: "row",
            gap: spacing.xs,
            justifyContent: "center",
          }}
        >
          {slides.map((item, index) => (
            <View
              key={item.section}
              style={{
                width: index === step ? 24 : 8,
                height: 6,
                borderRadius: radius.pill,
                backgroundColor: index === step ? colors.accent : colors.line,
              }}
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
            label={step === 2 ? "Get started" : "Continue"}
            style={{ flexGrow: 1 }}
            trailingIcon="arrow"
            onPress={() => act("continue")}
          />
        </View>
      </View>
    </View>
  );
}
