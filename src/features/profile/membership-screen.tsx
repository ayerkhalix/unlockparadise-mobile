import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { useAccount } from "@/lib/query/provider";
import { brand, motion, palette, radius, spacing, useAppTheme } from "@/theme";
import { travelerTypefaces } from "@/theme/typefaces";
import { AccountPanel } from "./account-panel";
import { passPrice, useMembershipPlans } from "./membership-catalog";
import { MembershipComparison } from "./membership-comparison";
import { MembershipLinks, MembershipSurface } from "./membership-surface";

const palawanPhoto = require("../../../assets/welcome/palawan-islands.webp");
const heroShade = require("../../../assets/brand/membership-shade.svg");
const heroEntrance = FadeIn.duration(motion.reveal).reduceMotion(
  ReduceMotion.System,
);
function MembershipHero({
  active,
  compact,
}: {
  active: boolean;
  compact: boolean;
}) {
  const { fontsReady, typography } = useAppTheme();
  const title = active ? "Your Palawan pass" : "Explorer+";
  const detail = active
    ? "Your guides, saved places and trip tools are ready."
    : "Unlock every Palawan guide and plan your trip day by day.";
  return (
    <View
      style={{
        minHeight: active ? 160 : 132,
        justifyContent: "center",
        overflow: "hidden",
        backgroundColor: brand.mapWater,
        borderRadius: radius.sheet,
        borderCurve: "continuous",
      }}
    >
      <Image
        source={palawanPhoto}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="right center"
        accessible={false}
      />
      <Image
        source={heroShade}
        style={StyleSheet.absoluteFill}
        contentFit="fill"
        accessible={false}
      />
      <Animated.View
        entering={heroEntrance}
        style={{
          paddingHorizontal: spacing.page,
          paddingVertical: spacing.md,
          gap: spacing.xs,
        }}
      >
        {active && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              alignSelf: "flex-start",
              gap: spacing.xs,
              borderRadius: radius.pill,
              backgroundColor: brand.goldWash,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
            }}
          >
            <Icon name="starFilled" size={14} color={brand.goldInk} />
            <Text style={{ ...typography.labelStrong, color: brand.goldInk }}>
              Explorer+
            </Text>
          </View>
        )}
        <Text
          accessibilityRole="header"
          style={{
            ...(fontsReady
              ? { fontFamily: travelerTypefaces.heritage }
              : typography.heading),
            color: palette.dark.text,
            fontSize: compact ? 32 : 35,
            lineHeight: compact ? 33 : 35,
            letterSpacing: -0.55,
            maxWidth: 252,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            ...typography.label,
            color: palette.dark.text,
            maxWidth: 275,
          }}
        >
          {detail}
        </Text>
      </Animated.View>
    </View>
  );
}

export function MembershipScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { colors, typography } = useAppTheme();
  const { identity, premium, restoring } = useAccount();
  const { data: plans = [] } = useMembershipPlans();
  const starting = plans.reduce<(typeof plans)[number] | undefined>(
    (lowest, plan) =>
      !lowest || plan.amount_centavos < lowest.amount_centavos ? plan : lowest,
    undefined,
  );

  return (
    <MembershipSurface
      action={
        <Action
          label="See plans"
          trailingIcon="arrow"
          style={{ borderRadius: radius.pill }}
          onPress={() => router.push("/membership-checkout")}
        />
      }
    >
      <MembershipHero active={premium} compact={width < 360} />
      {(!!identity || restoring) && <AccountPanel membershipOnly />}
      {starting && (
        <Text style={{ ...typography.label, color: colors.muted }}>
          <Text style={{ ...typography.labelStrong, color: colors.gold }}>
            From {passPrice(starting)}
          </Text>
          {" · One-time payment"}
        </Text>
      )}
      <View style={{ gap: spacing.sm }}>
        <EditorialTitle size="section" accessibilityRole="header">
          Compare membership
        </EditorialTitle>
        <MembershipComparison guest />
      </View>
      {premium && <MembershipLinks />}
    </MembershipSurface>
  );
}
