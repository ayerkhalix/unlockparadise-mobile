import { ScrollView, Text } from "react-native";
import { AccountPanel } from "@/features/profile/account-panel";
import { WebsiteAction } from "@/features/profile/website-action";
import { useAccount } from "@/lib/query/provider";
import { spacing, useAppTheme } from "@/theme";

export default function MembershipDetails() {
  const { verifiedOwner } = useAccount();
  const { colors, typography } = useAppTheme();
  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.page, gap: spacing.md }}
    >
      <AccountPanel membershipOnly />
      <Text style={{ ...typography.body, color: colors.text }}>
        Explorer+ includes premium destination guides, Bucketlist, Portfolio,
        and the trip planner.
      </Text>
      <Text style={{ ...typography.caption, color: colors.muted }}>
        Purchases are currently unavailable in the app.
      </Text>
      {!!verifiedOwner && (
        <WebsiteAction
          label="Get membership support"
          destination="membership-help"
        />
      )}
    </ScrollView>
  );
}
