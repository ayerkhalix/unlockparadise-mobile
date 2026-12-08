import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useIsFocused } from "expo-router";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { Icon } from "@/components/icon";
import { TravelerVectorScene } from "./traveler-vector-scene";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { useReducedLoadingMotion } from "@/lib/loading-motion";
import { useAccount } from "@/lib/query/provider";
import { resolveTravelerBadge } from "@/lib/traveler-theme";
import { spacing, useAppTheme } from "@/theme";
import { badgeFrame, travelerBadgeStyles } from "@/theme/traveler-badges";
import { travelerTypefaces } from "@/theme/typefaces";

export function TravelerIdentityBadge({
  interests,
  heading = false,
  compact = false,
  expanded,
  disclosureProgress,
  onToggle,
}: {
  interests: readonly string[];
  heading?: boolean;
  compact?: boolean;
  expanded?: boolean;
  disclosureProgress?: SharedValue<number>;
  onToggle?: () => void;
}) {
  const { fontsReady, scheme, typography } = useAppTheme();
  const { fontScale } = useWindowDimensions();
  const focused = useIsFocused();
  const { screenReader } = useAccessibilityPreferences();
  const reduced = useReducedLoadingMotion();
  const { identity } = useAccount();
  const { kind, motifs, title: baseTitle } = resolveTravelerBadge(interests);
  const title = baseTitle.replace(
    "Man/Woman of Culture",
    identity?.cultureTitle ?? "Culture Explorer",
  );
  const design = travelerBadgeStyles[kind];
  const accent =
    motifs.length > 1 && kind !== "wildcard"
      ? travelerBadgeStyles[motifs[1]].trim
      : design.trim;
  const wideTitle = fontScale >= 1.4 || title.length > 31 || compact;
  const fontSize = compact ? 14 : design.size;
  const animate = focused && !reduced && !screenReader;
  const chevron = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${(disclosureProgress?.get() ?? Number(!!expanded)) * 180}deg`,
      },
    ],
  }));

  const badge = (
    <View
      style={{
        width: compact ? undefined : "100%",
        maxWidth: badgeFrame.width,
        minHeight: compact ? 34 : badgeFrame.minHeight,
        alignSelf: "flex-start",
        justifyContent: "center",
        paddingVertical: compact ? spacing.xs : spacing.md,
        paddingHorizontal: compact ? spacing.md : spacing.page,
        borderRadius: compact ? 9 : badgeFrame.radius,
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
        <TravelerVectorScene
          kind={kind}
          animate={animate}
          style={styles.artwork}
        />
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
              borderWidth: compact ? StyleSheet.hairlineWidth : 1,
              borderRadius: compact ? 9 : badgeFrame.radius,
              borderColor: `${design.trim}${scheme === "dark" ? "c7" : "eb"}`,
              borderBottomColor: `${accent}9e`,
            },
          ]}
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: compact ? 6 : spacing.sm,
        }}
      >
        <Text
          accessibilityRole={heading ? "header" : undefined}
          accessibilityLabel={title}
          style={{
            ...(fontsReady && design.font
              ? { fontFamily: travelerTypefaces[design.font] }
              : typography.heading),
            color: badgeFrame.ink,
            maxWidth: wideTitle ? "100%" : "82%",
            flexShrink: 1,
            flexGrow: onToggle && !compact ? 1 : 0,
            fontSize,
            lineHeight: Math.ceil(fontSize * (compact ? 1.3 : 1.2)),
            letterSpacing: compact ? design.tracking * 0.7 : design.tracking,
            textTransform: design.uppercase ? "uppercase" : "none",
            textShadowColor: "rgba(0,0,0,0.72)",
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 4,
          }}
        >
          {title}
        </Text>
        {onToggle && (
          <Animated.View
            style={[
              {
                marginLeft: "auto",
                width: compact ? 18 : 28,
                height: compact ? 18 : 28,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: compact
                  ? "rgba(7, 14, 21, 0.42)"
                  : "rgba(7, 14, 21, 0.64)",
                borderRadius: 14,
              },
              chevron,
            ]}
          >
            <Icon name="down" size={compact ? 12 : 16} color={badgeFrame.ink} />
          </Animated.View>
        )}
      </View>
    </View>
  );
  return onToggle ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint="Shows or hides your traveler interests"
      accessibilityState={{ expanded }}
      onPress={onToggle}
      style={({ pressed }) => ({
        maxWidth: badgeFrame.width,
        alignSelf: compact ? "flex-start" : undefined,
        minHeight: compact ? 48 : undefined,
        justifyContent: "center",
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {badge}
    </Pressable>
  ) : (
    badge
  );
}

const styles = StyleSheet.create({
  artwork: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: "62%",
  },
});
