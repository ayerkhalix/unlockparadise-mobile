import { Text, View, useWindowDimensions } from "react-native";
import { useFonts } from "expo-font";
import { useIsFocused } from "expo-router";
import Animated from "react-native-reanimated";
import { Icon } from "@/components/icon";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import type { TravelerInterest } from "@/lib/api/traveler";
import { resolveTravelerBadge } from "@/lib/traveler-theme";
import { spacing, useAppTheme } from "@/theme";
import {
  travelerBadgeFonts,
  travelerBadgeStyles,
  travelerMotifIcons,
  travelerMotifMotion,
} from "@/theme/traveler-badges";

function TravelerMotif({
  interest,
  animate,
  index,
}: {
  interest: TravelerInterest;
  animate: boolean;
  index: number;
}) {
  const { scheme } = useAppTheme();
  const { fontScale } = useWindowDimensions();
  const [ink, , trim] = travelerBadgeStyles[interest][scheme];
  const { frames, duration } = travelerMotifMotion[interest];
  const glyphSize = Math.min(15, 18 / fontScale);
  const animatedStyle = animate
    ? {
        animationName: frames,
        animationDuration: duration,
        animationDelay: 130 + index * 95,
        animationTimingFunction: (interest === "river"
          ? "linear"
          : "ease-in-out") as "linear" | "ease-in-out",
        animationIterationCount: 2,
      }
    : undefined;

  return (
    <View
      style={{
        width: 25,
        height: 24,
        borderRadius: travelerBadgeStyles[interest].radius / 1.7,
        backgroundColor: `${trim}3d`,
        borderWidth: 1,
        borderColor: `${trim}88`,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {interest === "river" ? (
        <Animated.View
          style={[
            { position: "absolute", left: -4, flexDirection: "row" },
            animatedStyle,
          ]}
        >
          {[0, 1, 2].map((segment) => (
            <View key={segment} style={{ width: 15 }}>
              <Icon name="river" size={glyphSize} color={ink} />
            </View>
          ))}
        </Animated.View>
      ) : interest === "coffee" ? (
        <View style={{ paddingTop: 4 }}>
          <Icon name="coffee" size={glyphSize} color={ink} />
          <Animated.View
            style={[
              {
                position: "absolute",
                top: 0,
                left: 4,
                flexDirection: "row",
                gap: 3,
              },
              animatedStyle,
            ]}
          >
            <View
              style={{
                backgroundColor: ink,
                width: 1,
                height: 4,
                borderRadius: 1,
              }}
            />
            <View
              style={{
                backgroundColor: ink,
                width: 1,
                height: 3,
                borderRadius: 1,
              }}
            />
          </Animated.View>
        </View>
      ) : (
        <Animated.View style={animatedStyle}>
          <Icon
            name={travelerMotifIcons[interest]}
            size={glyphSize}
            color={ink}
          />
        </Animated.View>
      )}
    </View>
  );
}

export function TravelerIdentityBadge({
  interests,
  heading = false,
}: {
  interests: readonly string[];
  heading?: boolean;
}) {
  const { editorial, scheme } = useAppTheme();
  const focused = useIsFocused();
  const { reduceMotion, screenReader } = useAccessibilityPreferences();
  const [fontsReady] = useFonts(travelerBadgeFonts);
  const { kind, motifs, title } = resolveTravelerBadge(interests);
  const design = travelerBadgeStyles[kind];
  const [ink, paper, edge] = design[scheme];
  const mixed = motifs.length > 1;
  const animate = focused && reduceMotion === false && !screenReader;
  return (
    <View
      style={{
        maxWidth: "100%",
        alignSelf: "flex-start",
        flexDirection: mixed ? "column" : "row",
        alignItems: mixed ? "flex-start" : "center",
        gap: mixed ? spacing.xs : spacing.sm,
        paddingVertical: 6,
        paddingHorizontal: spacing.sm,
        borderWidth: 1,
        borderColor: edge,
        borderRadius: design.radius,
        borderCurve: "continuous",
        backgroundColor: paper,
      }}
    >
      <Text
        accessibilityRole={heading ? "header" : undefined}
        style={{
          color: ink,
          flexShrink: 1,
          fontFamily: (fontsReady && design.font) || editorial,
          fontSize: design.size,
          lineHeight: Math.ceil(design.size * 1.24),
          letterSpacing: design.tracking,
          textTransform: kind === "wildcard" ? "uppercase" : "none",
        }}
      >
        {title}
      </Text>
      {!!motifs.length && (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}
        >
          {motifs.map((interest, index) => (
            <TravelerMotif
              key={`${kind}:${interest}`}
              interest={interest}
              index={index}
              animate={animate}
            />
          ))}
        </View>
      )}
    </View>
  );
}
