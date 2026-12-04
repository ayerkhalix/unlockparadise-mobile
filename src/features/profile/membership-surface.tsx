import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusPanel } from "@/components/status-panel";
import { WebsiteAction } from "./website-action";
import type { useMembershipPlans } from "./membership-catalog";
import { spacing, useAppTheme } from "@/theme";

export function MembershipSurface({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  const { colors } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          width: "100%",
          maxWidth: 660,
          alignSelf: "center",
          paddingHorizontal: spacing.page,
          paddingTop: spacing.sm,
          paddingBottom: action ? spacing.lg : bottom + spacing.lg,
          gap: spacing.page,
        }}
      >
        {children}
      </ScrollView>
      {!!action && (
        <View
          style={{
            backgroundColor: colors.background,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: colors.line,
            paddingTop: spacing.sm,
            paddingBottom: Math.max(bottom, spacing.sm) + spacing.xs,
          }}
        >
          <View
            style={{
              alignSelf: "center",
              width: "100%",
              maxWidth: 660,
              paddingHorizontal: spacing.page,
              gap: spacing.xs,
            }}
          >
            {action}
          </View>
        </View>
      )}
    </View>
  );
}

export function MembershipPlanStatus({
  plans,
}: {
  plans: ReturnType<typeof useMembershipPlans>;
}) {
  if (plans.isPaused)
    return (
      <StatusPanel
        title="You’re offline"
        message="Connect to the internet to see current plans."
        inset={false}
      />
    );
  if (plans.isError)
    return (
      <StatusPanel
        title="Plans couldn’t load"
        onRetry={() => void plans.refetch()}
        inset={false}
      />
    );
  if (plans.isPending)
    return (
      <StatusPanel
        title="Loading plans"
        loading
        skeleton="plans"
        inset={false}
      />
    );
  return <StatusPanel title="No plans are available" inset={false} />;
}

export function MembershipLinks({ support = true }: { support?: boolean }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <WebsiteAction label="Terms of Service" destination="/terms/" />
      <WebsiteAction label="Refund Policy" destination="/refunds/" />
      {support && (
        <WebsiteAction
          label="Membership support"
          destination="membership-help"
        />
      )}
    </View>
  );
}
