import { useEffect } from "react";
import {
  View,
  useWindowDimensions,
  type DimensionValue,
  type ViewStyle,
} from "react-native";
import { useIsFocused } from "expo-router";
import Animated, {
  Easing,
  FadeOut,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { loadingMotion, radius, spacing, useAppTheme } from "@/theme";
import { useReducedLoadingMotion } from "@/lib/loading-motion";

export type SkeletonLayout =
  | "profile"
  | "cover"
  | "destination"
  | "guide"
  | "collection-cover"
  | "collection"
  | "itineraries"
  | "planner"
  | "plans"
  | "categories"
  | "details";

const fade = FadeOut.duration(loadingMotion.contentFade).reduceMotion(
  ReduceMotion.System,
);

export function SkeletonPlaceholder({
  label,
  layout,
  photoHeight,
}: {
  label: string;
  layout: SkeletonLayout;
  photoHeight?: number;
}) {
  const { colors } = useAppTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const focused = useIsFocused();
  const reduced = useReducedLoadingMotion();
  const opacity = useSharedValue(0.86);
  useEffect(() => {
    if (reduced || !focused) return;
    opacity.set(
      withRepeat(
        withTiming(0.63, {
          duration: loadingMotion.skeletonPulse,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      ),
    );
    return () => cancelAnimation(opacity);
  }, [focused, opacity, reduced]);
  const pulse = useAnimatedStyle(() => ({
    opacity: reduced ? 0.86 : opacity.get(),
  }));
  const frame = Math.min(600, width) - spacing.page * 2;
  const block = (
    width: DimensionValue,
    height: number,
    borderRadius: number = radius.control,
  ) => (
    <View
      style={{ width, height, borderRadius, backgroundColor: colors.raised }}
    />
  );
  const line = (width: DimensionValue, height = 12) => block(width, height, 5);
  const row: ViewStyle = {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  };
  const lines = (width: DimensionValue = "68%") => (
    <View style={{ gap: spacing.sm }}>
      {line(width, 15)}
      {line("47%")}
    </View>
  );
  const card = (
    photoHeight: number,
    details: boolean | "saved" | "trip" = true,
  ) => (
    <View
      style={{
        overflow: "hidden",
        borderRadius: radius.card,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.line,
      }}
    >
      {block("100%", photoHeight, 0)}
      {details === "saved" ? (
        <View style={{ ...row, minHeight: 64, padding: spacing.md }}>
          <View style={{ flex: 1 }}>{lines()}</View>
          {block(27, 27, radius.pill)}
        </View>
      ) : details === "trip" ? (
        <View
          style={{
            ...row,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
          }}
        >
          {line("42%")}
          {line("24%")}
          {block(18, 18, radius.pill)}
        </View>
      ) : (
        details && <View style={{ padding: spacing.md }}>{lines()}</View>
      )}
    </View>
  );
  let content;
  switch (layout) {
    case "profile":
      content = (
        <>
          <View style={row}>
            {block(64, 64, radius.pill)}
            <View style={{ flex: 1 }}>{lines("76%")}</View>
          </View>
          {block("100%", 59)}
          {line("52%", 17)}
          {card(Math.min(150, frame / 2.8), false)}
        </>
      );
      break;
    case "cover":
      content = card(Math.min(150, frame / 2.8), false);
      break;
    case "collection-cover":
      content = (
        <>
          {card(Math.min(240, frame / 1.7), "saved")}
          {card(Math.min(240, frame / 1.7), "saved")}
        </>
      );
      break;
    case "collection":
      content = (
        <View style={row}>
          {block(60, 60)}
          <View style={{ flex: 1 }}>{lines()}</View>
        </View>
      );
      break;
    case "destination":
      content = card(
        photoHeight ??
          Math.min(308, frame / 1.45, Math.max(170, height * 0.36)),
      );
      break;
    case "guide":
      content = (
        <>
          {card(Math.min(380, height * 0.52), false)}
          {lines("53%")}
          {block("100%", 61)}
        </>
      );
      break;
    case "itineraries":
      content = (
        <>
          {card(
            Math.min(154, Math.max(100, (width - spacing.page * 2) / 2.8)),
            "trip",
          )}
          {card(
            Math.min(154, Math.max(100, (width - spacing.page * 2) / 2.8)),
            "trip",
          )}
        </>
      );
      break;
    case "planner":
      content = (
        <>
          {card(144, false)}
          {block("100%", 48)}
          {card(98)}
        </>
      );
      break;
    case "plans":
      content = (
        <>
          {line("59%", 17)}
          <View
            style={{
              flexDirection:
                width >= 370 && fontScale <= 1.1 ? "row" : "column",
              gap: spacing.sm,
            }}
          >
            {Array.from({ length: 3 }, (_, index) => (
              <View
                key={index}
                style={{
                  flex: width >= 370 && fontScale <= 1.1 ? 1 : undefined,
                }}
              >
                {block("100%", width >= 370 && fontScale <= 1.1 ? 114 : 58)}
              </View>
            ))}
          </View>
        </>
      );
      break;
    case "categories":
      content = [0, 1].map((index) => (
        <View
          key={index}
          style={{
            flexDirection: fontScale > 1.35 ? "column" : "row",
            gap: spacing.sm,
          }}
        >
          {[0, 1].map((column) => (
            <View
              key={column}
              style={{ flex: fontScale > 1.35 ? undefined : 1 }}
            >
              {block("100%", 110)}
            </View>
          ))}
        </View>
      ));
      break;
    case "details":
      content = (
        <>
          {lines("56%")}
          {line("92%")}
          {line("75%")}
          {block("100%", 57)}
        </>
      );
      break;
  }
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      accessibilityLiveRegion="polite"
      exiting={fade}
      pointerEvents="none"
      style={[
        { gap: layout === "collection-cover" ? spacing.md : spacing.sm },
        pulse,
      ]}
    >
      {content}
    </Animated.View>
  );
}
