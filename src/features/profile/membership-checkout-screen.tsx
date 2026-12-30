import { ApplePasses } from "./apple-passes";
import { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { selectionAsync } from "expo-haptics";
import Animated from "react-native-reanimated";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import type { MembershipPlan } from "@/lib/api/membership-plans";
import { useAccount } from "@/lib/query/provider";
import { brand, motion, radius, spacing, useAppTheme } from "@/theme";
import { AccountPanel } from "./account-panel";
import {
  passDuration,
  passPrice,
  passSavings,
  useMembershipPlans,
} from "./membership-catalog";
import {
  MembershipLinks,
  MembershipPlanStatus,
  MembershipSurface,
} from "./membership-surface";
import { WebsiteAction } from "./website-action";

function PlanCard({
  plan,
  checked,
  savings,
  best,
  columns,
  motionEnabled,
  onSelect,
}: {
  plan: MembershipPlan;
  checked: boolean;
  savings: number;
  best: boolean;
  columns: boolean;
  motionEnabled: boolean;
  onSelect: () => void;
}) {
  const { colors, typography } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      aria-checked={checked}
      onPress={onSelect}
      style={{ flex: columns ? 1 : undefined, minWidth: 0 }}
    >
      {({ pressed }) => (
        <Animated.View
          style={[
            {
              flex: columns ? 1 : undefined,
              minHeight: columns ? 114 : 58,
              gap: spacing.xs,
              borderRadius: radius.card,
              borderCurve: "continuous",
              borderWidth: 1.5,
              borderColor: checked
                ? colors.accent
                : best
                  ? colors.gold
                  : colors.line,
              backgroundColor: checked ? colors.raised : colors.surface,
              opacity: pressed && !motionEnabled ? 0.85 : 1,
              paddingHorizontal: columns ? spacing.sm : spacing.md,
              paddingVertical: spacing.sm,
            },
            motionEnabled && {
              transform: [{ scale: pressed ? 0.98 : 1 }],
              transitionProperty: [
                "transform",
                "borderColor",
                "backgroundColor",
              ],
              transitionDuration: [
                motion.feedback,
                motion.reveal,
                motion.reveal,
              ],
              transitionTimingFunction: "ease-out",
            },
          ]}
        >
          <View
            style={{
              flexDirection: columns ? "column" : "row",
              flexWrap: columns ? "nowrap" : "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              columnGap: spacing.sm,
              rowGap: spacing.xs,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.xs,
                flexShrink: 1,
              }}
            >
              <Icon
                name={checked ? "check" : "trips"}
                color={checked ? colors.accent : colors.muted}
                size={14}
              />
              <Text
                style={{
                  ...typography.labelStrong,
                  color: colors.text,
                  flexShrink: 1,
                }}
              >
                {passDuration(plan.months)}
              </Text>
            </View>
            <Text
              style={{
                ...typography.section,
                fontSize: 23,
                color: colors.text,
              }}
            >
              {Platform.OS === "ios" ? "Explorer+" : passPrice(plan)}
            </Text>
          </View>
          {(savings > 0 || best) && (
            <Text
              style={{
                ...typography.captionStrong,
                color: best ? brand.goldInk : colors.accent,
                backgroundColor: best ? brand.goldWash : colors.raised,
                borderRadius: radius.control,
                alignSelf: columns ? "center" : "flex-start",
                paddingHorizontal: spacing.sm,
                paddingVertical: 1,
                lineHeight: 16,
                textAlign: columns ? "center" : "left",
              }}
            >
              {best ? "Best value" : ""}
              {best && savings > 0 ? (columns ? "\n" : " · ") : ""}
              {savings > 0 ? `Save ${savings}%` : ""}
            </Text>
          )}
        </Animated.View>
      )}
    </Pressable>
  );
}

export function MembershipCheckoutScreen() {
  const router = useRouter();
  const { plan: requestedPlan } = useLocalSearchParams<{ plan?: string }>();
  const [selectedId, setSelectedId] = useState<string>();
  const { width, fontScale } = useWindowDimensions();
  const { identity, premium, verifiedOwner, restoring } = useAccount();
  const { colors, typography } = useAppTheme();
  const { reduceMotion } = useAccessibilityPreferences();
  const plans = useMembershipPlans();
  const available = plans.data ?? [];
  const selected =
    available.find((plan) => plan.id === (selectedId ?? requestedPlan)) ??
    available[0];
  const monthly = available.find((plan) => plan.months === 1);
  const best = available.find(
    (plan) =>
      available.length > 1 &&
      plan.months > 1 &&
      available.every(
        (other) =>
          other.id === plan.id ||
          plan.amount_centavos / plan.months <
            other.amount_centavos / other.months,
      ),
  );
  const columns = width >= 370 && fontScale <= 1.1;
  const browser = Platform.OS === "web";
  const guest = !identity && !restoring;

  const appleEnabled =
    Platform.OS === "ios" && process.env.EXPO_PUBLIC_APPLE_IAP === "true";
  const action =
    selected &&
    (browser ? (
      <WebsiteAction
        label="Open website checkout"
        destination={`/checkout/?plan=${encodeURIComponent(selected.id)}`}
        variant="primary"
      />
    ) : guest ? (
      <Action
        label="Create Explorer+ account"
        trailingIcon="person"
        onPress={() =>
          router.push({
            pathname: "/sign-up-email",
            params: { plan: selected.id },
          })
        }
      />
    ) : appleEnabled && identity && verifiedOwner ? (
      <ApplePasses key={identity.id} owner={identity.id} plan={selected.id} />
    ) : undefined);

  return (
    <MembershipSurface action={action}>
      <EditorialTitle accessibilityRole="header" size="display">
        {premium ? "Extend Explorer+" : "Choose an Explorer+ pass"}
      </EditorialTitle>
      {selected ? (
        <>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Explorer+ passes"
            style={{
              flexDirection: columns ? "row" : "column",
              gap: spacing.sm,
            }}
          >
            {available.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                checked={plan.id === selected.id}
                savings={Platform.OS === "ios" ? 0 : passSavings(plan, monthly)}
                best={Platform.OS !== "ios" && plan.id === best?.id}
                columns={columns}
                motionEnabled={reduceMotion === false}
                onSelect={() => {
                  if (selected.id === plan.id) return;
                  setSelectedId(plan.id);
                  if (!browser) void selectionAsync().catch(() => {});
                }}
              />
            ))}
          </View>
          <View
            style={{
              gap: spacing.sm,
              padding: spacing.md,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.line,
              borderRadius: radius.card,
              backgroundColor: colors.surface,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "baseline",
                gap: spacing.sm,
              }}
            >
              <Text style={{ ...typography.label, color: colors.muted }}>
                {passDuration(selected.months)}{" "}
                {appleEnabled ? "subscription" : "pass total"}
              </Text>
              <Text
                style={{
                  ...typography.title,
                  color: colors.text,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {appleEnabled
                  ? "See App Store price below"
                  : passPrice(selected)}
              </Text>
            </View>
            {!browser && !appleEnabled && (
              <Text style={{ ...typography.caption, color: colors.muted }}>
                In-app purchases are unavailable.
              </Text>
            )}
          </View>
        </>
      ) : (
        <MembershipPlanStatus plans={plans} />
      )}
      {!!identity && !verifiedOwner && <AccountPanel membershipOnly />}
      {!!verifiedOwner && !!identity?.email && (
        <View style={{ gap: spacing.xs }}>
          <Text style={{ ...typography.label, color: colors.muted }}>
            Signed in as
          </Text>
          <Text selectable style={{ ...typography.body, color: colors.text }}>
            {identity.email}
          </Text>
        </View>
      )}
      <MembershipLinks />
    </MembershipSurface>
  );
}
