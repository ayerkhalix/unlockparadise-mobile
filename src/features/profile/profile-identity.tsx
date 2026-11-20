import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Icon } from "@/components/icon";
import { interestLabels, type TravelerInterest } from "@/lib/api/traveler";
import { radius, spacing, useAppTheme } from "@/theme";
import { travelerMotifIcons } from "@/theme/traveler-badges";
import { TravelerIdentityBadge } from "./traveler-identity-badge";

export function ProfileIdentity({
  interests,
}: {
  interests: readonly TravelerInterest[];
}) {
  const { colors, typography } = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const height = useSharedValue(0);
  const progress = useSharedValue(0);
  const shown = expanded && interests.length > 0;

  useEffect(() => {
    progress.set(
      withTiming(shown ? 1 : 0, {
        duration: 230,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [progress, shown]);
  const reveal = useAnimatedStyle(() => ({
    height: height.get() * progress.get(),
    opacity: interpolate(progress.get(), [0, 0.25, 1], [0, 0.1, 1]),
  }));

  return (
    <View>
      <TravelerIdentityBadge
        interests={interests}
        expanded={shown}
        disclosureProgress={progress}
        onToggle={
          interests.length ? () => setExpanded((value) => !value) : undefined
        }
      />
      {!!interests.length && (
        <Animated.View
          accessibilityElementsHidden={!shown}
          importantForAccessibility={shown ? "auto" : "no-hide-descendants"}
          pointerEvents={shown ? "auto" : "none"}
          style={[{ overflow: "hidden" }, reveal]}
        >
          <View
            onLayout={({ nativeEvent }) =>
              height.set(nativeEvent.layout.height)
            }
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              flexDirection: "row",
              flexWrap: "wrap",
              gap: spacing.sm,
              paddingTop: spacing.md,
              paddingBottom: spacing.xs,
            }}
          >
            {interests.map((key) => (
              <View
                key={key}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: 6,
                  backgroundColor: colors.raised,
                  borderRadius: radius.pill,
                  maxWidth: "100%",
                }}
              >
                <Icon
                  name={travelerMotifIcons[key]}
                  size={14}
                  color={colors.accent}
                />
                <Text
                  style={{
                    ...typography.caption,
                    color: colors.text,
                    flexShrink: 1,
                  }}
                >
                  {interestLabels[key]}
                </Text>
              </View>
            ))}
          </View>
        </Animated.View>
      )}
    </View>
  );
}
