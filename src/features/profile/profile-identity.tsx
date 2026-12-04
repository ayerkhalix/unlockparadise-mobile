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
import { interestLabels, type TravelerInterest } from "@/lib/api/traveler";
import { radius, spacing, useAppTheme } from "@/theme";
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
        compact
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
              gap: spacing.xs,
              paddingTop: spacing.sm,
              paddingBottom: spacing.xs,
            }}
          >
            {interests.map((key) => (
              <Text
                key={key}
                style={{
                  ...typography.caption,
                  color: colors.text,
                  backgroundColor: colors.raised,
                  borderRadius: radius.pill,
                  overflow: "hidden",
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                  fontSize: 12,
                  lineHeight: 17,
                }}
              >
                {interestLabels[key]}
              </Text>
            ))}
          </View>
        </Animated.View>
      )}
    </View>
  );
}
