import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { Action } from "@/components/action";
import { AccountPanel } from "@/features/profile/account-panel";
import { openAccountWebsite } from "@/lib/auth/actions";
import { useAccount } from "@/lib/query/provider";
import { spacing, typography, useAppTheme } from "@/theme";

export default function MembershipDetails() {
  const { verifiedOwner } = useAccount();
  const { colors } = useAppTheme();
  const [error, setError] = useState("");
  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.page, gap: spacing.md }}
    >
      <AccountPanel membershipOnly />
      {!!verifiedOwner && (
        <Action
          variant="secondary"
          label="Manage on website"
          onPress={() => {
            setError("");
            void openAccountWebsite("/account/").catch(() =>
              setError("The website couldn’t open."),
            );
          }}
        />
      )}
      {!!error && (
        <Text
          accessibilityRole="alert"
          style={{ ...typography.body, color: colors.danger }}
        >
          {error}
        </Text>
      )}
    </ScrollView>
  );
}
