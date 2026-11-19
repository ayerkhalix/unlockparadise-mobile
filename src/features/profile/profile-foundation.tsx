import { View, Text, ScrollView } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAccount } from "@/lib/query/provider";
import { BrandHeader } from "@/components/brand-header";
import { RoundAction } from "@/components/round-action";
import { EditorialTitle } from "@/components/editorial-title";
import { AccountPanel } from "./account-panel";
import { MemberProfile } from "./member-profile";
import { TravelerScenery } from "./traveler-scenery";
import { radius, spacing, useAppTheme } from "@/theme";

export function ProfileFoundation() {
  const { colors, typography } = useAppTheme();
  const { verifiedOwner, identity } = useAccount();
  const insets = useSafeAreaInsets();
  if (verifiedOwner) return <MemberProfile key={verifiedOwner} />;
  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.page,
        paddingTop: insets.top + spacing.sm,
        gap: spacing.xl,
      }}
    >
      <BrandHeader
        actions={
          <RoundAction
            icon="settings"
            label="Profile settings"
            onPress={() => router.push("/profile-settings")}
          />
        }
      />
      <View style={{ gap: spacing.md, paddingVertical: spacing.xl }}>
        <EditorialTitle size="display">Your Palawan story</EditorialTitle>
        <Text style={{ ...typography.body, color: colors.muted }}>
          Save places you want to see. Keep the ones you’ve discovered.
        </Text>
      </View>
      <View
        style={{
          backgroundColor: colors.raised,
          borderRadius: radius.card,
          minHeight: 180,
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <TravelerScenery theme="neutral" />
        <AccountPanel key={identity?.id ?? "guest"} />
      </View>
    </ScrollView>
  );
}
