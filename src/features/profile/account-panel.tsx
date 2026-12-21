import { useRef, useState } from "react";
import { Text, View } from "react-native";
import { useIsFocused, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { z } from "zod";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { membershipsSchema } from "@/lib/api/account";
import { signOutCurrentDevice } from "@/lib/auth/actions";
import { api, useAccount, useVerificationTime } from "@/lib/query/provider";
import { SkeletonPlaceholder } from "@/components/skeleton-placeholder";
import { radius, spacing, useAppTheme } from "@/theme";
import { passDuration } from "./membership-catalog";
import { getMembershipStatus } from "./membership-status";
import { WebsiteAction } from "./website-action";

const statusEntrance = FadeIn.duration(220).reduceMotion(ReduceMotion.System);
const termsResponse = z.object({ redirect_to: z.string() });

export function AccountPanel({
  membershipOnly = false,
}: {
  membershipOnly?: boolean;
}) {
  const router = useRouter();
  const { colors, typography } = useAppTheme();
  const {
    identity,
    restoring,
    profile,
    verifiedOwner: owner,
    premium,
    checking,
    reconnecting,
    retry,
  } = useAccount();
  const verifiedAt = useVerificationTime();
  const focused = useIsFocused();
  const [message, setMessage] = useState("");
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const memberships = useQuery({
    queryKey: ["account", owner, "memberships"],
    enabled: Boolean(owner) && focused,
    queryFn: ({ signal }) =>
      api.get("/api/v1/memberships/", membershipsSchema, {
        auth: "required",
        owner,
        signal,
      }),
  });
  const { state, plan } = getMembershipStatus(
    premium,
    memberships.data,
    Math.max(verifiedAt, memberships.dataUpdatedAt),
  );
  const paidThrough = plan?.paid_through ? new Date(plan.paid_through) : null;
  const months = plan?.membership_plans?.months;
  const planLabel = months ? passDuration(months) : undefined;
  const waiting =
    !memberships.isPaused && (memberships.isPending || memberships.isFetching);
  const statusText = {
    active: "Explorer+ is active",
    free: "Explorer · Free",
    expired: "Explorer+ pass expired",
    unknown: waiting
      ? premium
        ? "Explorer+"
        : "Explorer"
      : "Membership details couldn’t be verified.",
  }[state];

  async function signOut() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const failure = await signOutCurrentDevice();
      if (failure) setMessage(failure);
      else
        router.push({ pathname: "/sign-in", params: { source: "sign-out" } });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function acceptTerms() {
    if (pending.current || !identity || profile?.data.id !== identity.id)
      return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    try {
      await api.acceptAccountTerms(termsResponse, identity.id);
      const result = await retry();
      if (!result.data?.data.terms_accepted_at || result.isError)
        setMessage("Couldn’t verify your account yet. Check account access.");
    } catch {
      setMessage("Couldn’t save your agreement. Try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <View
      style={{
        backgroundColor:
          membershipOnly && premium ? colors.raised : colors.surface,
        borderRadius: radius.card,
        borderCurve: "continuous",
        padding: membershipOnly ? spacing.page : spacing.md,
        gap: spacing.sm,
      }}
    >
      {identity ? (
        <>
          {owner ? (
            <>
              {!membershipOnly && (
                <EditorialTitle size="section">
                  {profile?.data.display_name}
                </EditorialTitle>
              )}
              {!membershipOnly && !!identity.email && (
                <Text style={{ ...typography.body, color: colors.muted }}>
                  {identity.email}
                </Text>
              )}
              {membershipOnly && (
                <EditorialTitle size="card" accessibilityRole="header">
                  Your membership
                </EditorialTitle>
              )}
              <Animated.View
                key={membershipOnly ? statusText : "account-status"}
                entering={membershipOnly ? statusEntrance : undefined}
                accessibilityLiveRegion={membershipOnly ? "polite" : "none"}
                style={{ gap: spacing.xs }}
              >
                <Text
                  style={{
                    ...typography.label,
                    color: premium ? colors.gold : colors.text,
                  }}
                >
                  {membershipOnly
                    ? statusText
                    : premium
                      ? "Explorer+"
                      : "Explorer"}
                </Text>
                {(membershipOnly || premium) && !!planLabel && (
                  <Text style={{ ...typography.caption, color: colors.muted }}>
                    {planLabel}
                  </Text>
                )}
                {(membershipOnly || premium) && paidThrough && (
                  <Text style={{ ...typography.caption, color: colors.muted }}>
                    {state === "expired" ? "Ended " : "Paid through "}
                    {paidThrough.toLocaleDateString("en-PH", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "Asia/Manila",
                    })}
                  </Text>
                )}
              </Animated.View>
              {(memberships.isError ||
                (membershipOnly &&
                  !waiting &&
                  state === "unknown" &&
                  !memberships.isPaused)) && (
                <Action
                  label="Retry plan details"
                  variant="quiet"
                  onPress={() => {
                    if (membershipOnly) void retry();
                    void memberships.refetch();
                  }}
                />
              )}
            </>
          ) : (
            <>
              {checking ? (
                <SkeletonPlaceholder layout="details" label="Loading profile" />
              ) : (
                <Text style={{ ...typography.body, color: colors.muted }}>
                  {profile
                    ? "Review the terms and privacy policy to finish setting up your account."
                    : reconnecting
                      ? "Reconnect to load your profile."
                      : "Account access couldn’t be verified."}
                </Text>
              )}
              {profile && (
                <>
                  <WebsiteAction
                    label="Terms of Service"
                    destination="/terms/"
                  />
                  <WebsiteAction
                    label="Privacy Policy"
                    destination="/privacy-policy/"
                  />
                  <Action
                    label="Agree and continue"
                    busy={busy}
                    onPress={() => void acceptTerms()}
                  />
                </>
              )}
              {!checking && !profile && (
                <Action
                  label="Retry"
                  variant="quiet"
                  busy={checking}
                  onPress={() => void retry()}
                />
              )}
            </>
          )}
          {!membershipOnly && (
            <Action
              label="Sign out"
              variant="quiet"
              busy={busy}
              onPress={() => void signOut()}
            />
          )}
        </>
      ) : restoring ? (
        <SkeletonPlaceholder layout="profile" label="Loading profile" />
      ) : (
        <>
          <Text style={{ ...typography.body, color: colors.muted }}>
            Sign in to see your membership and access destination guides.
          </Text>
          <Action label="Sign in" onPress={() => router.push("/sign-in")} />
        </>
      )}
      {!!message && (
        <Text
          accessibilityRole="alert"
          style={{ ...typography.body, color: colors.danger }}
        >
          {message}
        </Text>
      )}
    </View>
  );
}
