import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { useIsFocused } from "expo-router";
import Animated from "react-native-reanimated";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { resolveTravelerBadge } from "@/lib/traveler-theme";
import { spacing, useAppTheme } from "@/theme";
import {
  badgeFrame,
  travelerBadgeEffects,
  travelerBadgeStyles,
} from "@/theme/traveler-badges";
import { travelerTypefaces } from "@/theme/typefaces";

export function TravelerIdentityBadge({
  interests,
  heading = false,
}: {
  interests: readonly string[];
  heading?: boolean;
}) {
  const { fontsReady, scheme, typography } = useAppTheme();
  const { fontScale } = useWindowDimensions();
  const focused = useIsFocused();
  const { reduceMotion, screenReader } = useAccessibilityPreferences();
  const { kind, motifs, title } = resolveTravelerBadge(interests);
  const design = travelerBadgeStyles[kind];
  const accent =
    motifs.length > 1 && kind !== "wildcard"
      ? travelerBadgeStyles[motifs[1]].trim
      : design.trim;
  const wideTitle = fontScale >= 1.4 || title.length > 31;
  const animate = focused && reduceMotion === false && !screenReader;

  return (
    <View
      style={{
        width: "100%",
        maxWidth: badgeFrame.width,
        minHeight: badgeFrame.minHeight,
        alignSelf: "flex-start",
        justifyContent: "center",
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.page,
        borderRadius: badgeFrame.radius,
        borderCurve: "continuous",
        backgroundColor: design.night,
        overflow: "hidden",
      }}
    >
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={StyleSheet.absoluteFill}
      >
        <Image
          source={design.image}
          contentFit="cover"
          contentPosition={{ left: "100%", top: design.y }}
          transition={animate ? 120 : 0}
          style={StyleSheet.absoluteFill}
        />
        {animate &&
          travelerBadgeEffects[kind].map((effect, index) => (
            <Animated.View
              key={`${kind}:${index}`}
              style={[
                effect.region,
                {
                  position: "absolute",
                  opacity: 0,
                  experimental_backgroundImage: effect.gradient,
                  animationName: effect.keyframes,
                  animationDuration: effect.duration,
                  animationDelay: index * 220,
                  animationTimingFunction: "ease-in-out",
                  animationIterationCount: 2,
                },
              ]}
            />
          ))}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              experimental_backgroundImage: wideTitle
                ? badgeFrame.strongScrim
                : badgeFrame.scrim,
            },
          ]}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              borderWidth: 1,
              borderRadius: badgeFrame.radius,
              borderColor: `${design.trim}${scheme === "dark" ? "c7" : "eb"}`,
              borderBottomColor: `${accent}9e`,
            },
          ]}
        />
      </View>
      <Text
        accessibilityRole={heading ? "header" : undefined}
        accessibilityLabel={title}
        style={{
          ...(fontsReady && design.font
            ? { fontFamily: travelerTypefaces[design.font] }
            : typography.heading),
          color: badgeFrame.ink,
          maxWidth: wideTitle ? "100%" : "82%",
          fontSize: design.size,
          lineHeight: Math.ceil(design.size * 1.2),
          letterSpacing: design.tracking,
          textTransform: design.uppercase ? "uppercase" : "none",
          textShadowColor: "rgba(0,0,0,0.72)",
          textShadowOffset: { width: 0, height: 1 },
          textShadowRadius: 4,
        }}
      >
        {title}
      </Text>
    </View>
  );
}
