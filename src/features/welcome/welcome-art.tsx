import { Image } from "expo-image";
import { useEffect, useRef } from "react";
import { AppState, Platform, StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { PhotoShade } from "@/components/photo-shade";
import {
  brand,
  palette,
  radius,
  spacing,
  tutorialMotion,
  useAppTheme,
} from "@/theme";

const cowrie = require("../../../assets/welcome/palawan-islands.webp");
const calampinay = require("../../../assets/feature-previews/calampinay-river-lagoon.webp");
const canigaran = require("../../../assets/feature-previews/canigaran-beach.webp");
const outline = require("../../../assets/brand/palawan.svg");
const lengths = [
  tutorialMotion.discover,
  tutorialMotion.explore,
  tutorialMotion.plan,
];

function DemoPhoto({ size, source }: { size: number; source: number }) {
  return (
    <Image
      source={source}
      accessible={false}
      style={{ width: size, height: size, borderRadius: radius.control }}
      contentFit="cover"
    />
  );
}

export function WelcomeArt({
  step,
  height,
  focused,
  reduceMotion,
}: {
  step: number;
  height: number;
  focused: boolean;
  reduceMotion?: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const progress = useSharedValue(0);
  const played = useRef(false);
  useEffect(() => {
    const settle = () => {
      played.current = true;
      cancelAnimation(progress);
      progress.set(1);
    };
    if (
      !focused ||
      reduceMotion ||
      (AppState.currentState && AppState.currentState !== "active")
    ) {
      settle();
      return;
    }
    if (reduceMotion === undefined || played.current) return;
    played.current = true;
    progress.set(
      withTiming(1, { duration: lengths[step], easing: Easing.linear }),
    );
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") settle();
    });
    return () => {
      cancelAnimation(progress);
      subscription.remove();
    };
  }, [focused, progress, reduceMotion, step]);
  const camera = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(progress.get(), [0, 0.5, 1], [1, 1.06, 1.06]) },
    ],
  }));
  const marker = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.13, 0.34], [0, 1], "clamp"),
    transform: [
      {
        translateY: interpolate(progress.get(), [0.13, 0.34], [6, 0], "clamp"),
      },
    ],
  }));
  const preview = useAnimatedStyle(() => {
    const amount = Easing.out(Easing.cubic)(
      interpolate(progress.get(), [0.39, 0.66], [0, 1], "clamp"),
    );
    return { opacity: amount, transform: [{ translateY: 14 * (1 - amount) }] };
  });
  const photo = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.64, 0.86], [0, 1], "clamp"),
  }));
  const saved = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.22, 0.4], [0, 1], "clamp"),
  }));
  const schedule = useAnimatedStyle(() => {
    const amount = Easing.out(Easing.cubic)(
      interpolate(progress.get(), [0.47, 0.85], [0, 1], "clamp"),
    );
    return { opacity: amount, transform: [{ translateY: (1 - amount) * 14 }] };
  });
  const frame = {
    height,
    overflow: "hidden" as const,
    borderRadius: radius.sheet,
    borderCurve: "continuous" as const,
  };
  const thumbnail = height < 220 ? 38 : 60;
  const hidden = reduceMotion === undefined;

  if (step === 0)
    return (
      <View
        style={[frame, { backgroundColor: brand.mapWater }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel="Cowrie Island, Puerto Princesa City. Outrigger boats off a white-sand beach."
      >
        <Image
          source={cowrie}
          accessible={false}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={{ top: "42%", left: "50%" }}
        />
        <PhotoShade caption />
        <View
          style={{
            position: "absolute",
            bottom: spacing.md,
            left: spacing.md,
            right: spacing.md,
          }}
        >
          <EditorialTitle
            size="section"
            maxFontSizeMultiplier={1.3}
            style={{ color: palette.dark.text }}
          >
            Cowrie Island
          </EditorialTitle>
          <Text
            maxFontSizeMultiplier={1.3}
            style={{ ...typography.caption, color: palette.dark.muted }}
          >
            Puerto Princesa City · Islands
          </Text>
        </View>
      </View>
    );

  if (step === 1)
    return (
      <View
        style={[frame, { backgroundColor: brand.mapWater }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel="An El Nido area marker reveals Calampinay River Lagoon, a destination in the Rivers category."
      >
        {!hidden && (
          <>
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                { bottom: height * 0.12 },
                camera,
              ]}
            >
              <Image
                source={outline}
                style={StyleSheet.absoluteFill}
                contentFit="contain"
              />
            </Animated.View>
            <Animated.View
              style={[
                {
                  position: "absolute",
                  top: "17%",
                  left: "56%",
                  gap: spacing.xs,
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: brand.goldWash,
                  borderRadius: radius.pill,
                  paddingVertical: spacing.xs,
                  paddingHorizontal: spacing.sm,
                },
                marker,
              ]}
            >
              <Icon name="pin" size={14} color={brand.goldInk} />
              <Text style={{ ...typography.caption, color: brand.goldInk }}>
                El Nido
              </Text>
            </Animated.View>
            <Animated.View
              style={[
                {
                  position: "absolute",
                  bottom: spacing.md,
                  left: spacing.md,
                  right: spacing.md,
                  backgroundColor: colors.surface,
                  padding: spacing.sm,
                  gap: spacing.sm,
                  borderRadius: radius.card,
                },
                preview,
              ]}
            >
              <View
                style={{
                  alignSelf: "center",
                  width: 26,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: colors.line,
                }}
              />
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.md,
                }}
              >
                <Animated.View style={photo}>
                  <DemoPhoto size={thumbnail} source={calampinay} />
                </Animated.View>
                <View style={{ flex: 1 }}>
                  <EditorialTitle size="card" maxFontSizeMultiplier={1.25}>
                    Calampinay River Lagoon
                  </EditorialTitle>
                  <Text
                    maxFontSizeMultiplier={1.25}
                    style={{ ...typography.caption, color: colors.muted }}
                  >
                    El Nido · Rivers
                  </Text>
                </View>
              </View>
            </Animated.View>
          </>
        )}
      </View>
    );

  return (
    <View
      style={[
        frame,
        {
          backgroundColor: colors.raised,
          padding: spacing.md,
          justifyContent: "center",
          gap: spacing.md,
        },
      ]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Sample Bucketlist and itinerary. Canigaran Beach is saved, then scheduled for 9 AM with Cowrie Island as a flexible stop."
    >
      {!hidden && (
        <>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.md,
              padding: spacing.sm,
              borderRadius: radius.card,
              backgroundColor: colors.surface,
            }}
          >
            <DemoPhoto size={thumbnail} source={canigaran} />
            <View style={{ flex: 1 }}>
              <EditorialTitle size="card" maxFontSizeMultiplier={1.25}>
                Canigaran Beach
              </EditorialTitle>
              <Text
                maxFontSizeMultiplier={1.25}
                style={{ ...typography.caption, color: colors.muted }}
              >
                Bucketlist example
              </Text>
            </View>
            <View
              style={{
                width: 32,
                height: 32,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="saved" size={18} color={colors.muted} />
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: colors.raised,
                    borderRadius: radius.control,
                  },
                  saved,
                ]}
              >
                {Platform.OS === "web" ? (
                  <Text style={{ ...typography.label, color: colors.accent }}>
                    ✓
                  </Text>
                ) : (
                  <Icon name="check" size={18} color={colors.accent} />
                )}
              </Animated.View>
            </View>
          </View>
          <Animated.View
            style={[
              {
                backgroundColor: colors.surface,
                padding: spacing.md,
                borderRadius: radius.card,
                gap: spacing.sm,
              },
              schedule,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.25}
              style={{ ...typography.label, color: colors.accent }}
            >
              Day 1 · Puerto Princesa City
            </Text>
            <Text
              maxFontSizeMultiplier={1.25}
              style={{ ...typography.label, color: colors.text }}
            >
              9:00 AM · Canigaran Beach
            </Text>
            {height >= 205 && (
              <Text
                maxFontSizeMultiplier={1.25}
                style={{ ...typography.caption, color: colors.muted }}
              >
                Flexible · Cowrie Island
              </Text>
            )}
          </Animated.View>
        </>
      )}
    </View>
  );
}
