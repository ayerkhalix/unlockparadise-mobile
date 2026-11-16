import { useRef, useState } from "react";
import { Text, View } from "react-native";
import { router, useIsFocused } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { membershipsSchema } from "@/lib/api/account";
import { openAccountWebsite } from "@/lib/auth/actions";
import { supabase } from "@/lib/auth/supabase";
import { api, useAccount } from "@/lib/query/provider";
import { radius, spacing, typography, useAppTheme } from "@/theme";

export function AccountPanel({
  membershipOnly = false,
}: {
  membershipOnly?: boolean;
}) {
  const { colors } = useAppTheme();
  const {
    identity,
    restoring,
    profile,
    verifiedAt,
    verifiedOwner: owner,
    premium,
    checking,
    retry,
  } = useAccount();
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
  const plan =
    premium && !memberships.isError && memberships.data?.premium
      ? memberships.data.data.find(
          (item) =>
            (item.status === "active" || item.status === "cancelled") &&
            item.paid_through &&
            Date.parse(item.paid_through) > verifiedAt,
        )
      : undefined;
  const paidThrough = plan?.paid_through ? new Date(plan.paid_through) : null;
  const planLabel =
    plan?.kind === "once"
      ? "One-time membership"
      : plan?.membership_plans?.label;

  async function signOut() {
    if (pending.current || !supabase) return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error)
        setMessage(
          "Sign-out couldn’t finish. Check your connection and try again.",
        );
    } catch {
      setMessage("Sign-out couldn’t finish. Try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.card,
        padding: spacing.md,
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
              <Text
                style={{
                  ...typography.label,
                  color: premium ? colors.gold : colors.text,
                }}
              >
                {premium ? "Explorer+" : "Explorer"}
              </Text>
              {!!planLabel && (
                <Text style={{ ...typography.caption, color: colors.muted }}>
                  {planLabel}
                </Text>
              )}
              {paidThrough && Number.isFinite(paidThrough.getTime()) && (
                <Text style={{ ...typography.caption, color: colors.muted }}>
                  Paid through {paidThrough.toLocaleDateString()}
                </Text>
              )}
              {memberships.isError && (
                <Action
                  label="Retry plan details"
                  variant="quiet"
                  onPress={() => void memberships.refetch()}
                />
              )}
            </>
          ) : (
            <>
              <Text style={{ ...typography.body, color: colors.muted }}>
                {profile
                  ? "Finish account setup on the website, then check your account again."
                  : checking
                    ? "Checking your account…"
                    : "Account access couldn’t be verified."}
              </Text>
              {profile && (
                <Action
                  label="Continue on the website"
                  variant="secondary"
                  onPress={() => {
                    void openAccountWebsite("/auth/complete-account/").catch(
                      () => setMessage("The website couldn’t open. Try again."),
                    );
                  }}
                />
              )}
              <Action
                label="Check account access"
                variant="quiet"
                busy={checking}
                onPress={() => void retry()}
              />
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
        <Text style={{ ...typography.body, color: colors.muted }}>
          Checking your session…
        </Text>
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
