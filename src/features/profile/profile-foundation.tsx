import Animated from "react-native-reanimated";
import { useRouter } from "expo-router";
import { useAccount } from "@/lib/query/provider";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { useTabHeader } from "@/components/tab-header";
import { SkeletonPlaceholder } from "@/components/skeleton-placeholder";
import { AccountPanel } from "./account-panel";
import { MemberProfile } from "./member-profile";
import { spacing } from "@/theme";

export function ProfileFoundation() {
  const router = useRouter();
  const { verifiedOwner, identity, restoring, checking, reconnecting } =
    useAccount();
  const { headerInset, onScroll } = useTabHeader();
  if (verifiedOwner) return <MemberProfile key={verifiedOwner} />;
  return (
    <Animated.ScrollView
      onScroll={onScroll}
      scrollEventThrottle={16}
      contentContainerStyle={{
        width: "100%",
        maxWidth: 600,
        alignSelf: "center",
        padding: spacing.page,
        paddingTop: headerInset + spacing.sm,
        gap: spacing.lg,
      }}
    >
      {restoring || (identity && checking && !reconnecting) ? (
        <SkeletonPlaceholder layout="profile" label="Loading your profile" />
      ) : (
        identity && (
          <>
            <EditorialTitle size="display" accessibilityRole="header">
              Your Palawan story
            </EditorialTitle>
            <AccountPanel key={identity.id} />
          </>
        )
      )}
      <Action
        label="Membership plans"
        variant="secondary"
        align="leading"
        trailingIcon="chevron"
        onPress={() => router.push("/membership-details")}
      />
    </Animated.ScrollView>
  );
}
