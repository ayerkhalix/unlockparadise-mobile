import { router } from "expo-router";
import { Platform, View } from "react-native";
import { Action } from "@/components/action";
import { StatusPanel } from "@/components/status-panel";
import { useAccount } from "@/lib/query/provider";
import { spacing } from "@/theme";

export function TripAccess() {
  const account = useAccount();
  if (Platform.OS === "web")
    return (
      <StatusPanel
        title="Plan in the mobile app"
        message="Open Unlock Paradise on your phone to access your itineraries."
      />
    );
  if (
    account.restoring ||
    (account.identity && !account.profile && account.checking)
  )
    return <StatusPanel title="Checking account" loading />;
  if (!account.identity)
    return (
      <View>
        <StatusPanel
          title="Sign in to plan a trip"
          message="Your itineraries are available with Explorer+."
        />
        <Action
          label="Sign in"
          style={{ marginHorizontal: spacing.page }}
          onPress={() => router.push("/sign-in")}
        />
      </View>
    );
  if (!account.verifiedOwner)
    return (
      <View>
        <StatusPanel
          title="Check your account"
          message="Open Profile to check your connection or finish account setup."
        />
        <Action
          label="Open Profile"
          variant="secondary"
          style={{ marginHorizontal: spacing.page }}
          onPress={() => router.navigate("/profile")}
        />
      </View>
    );
  return (
    <StatusPanel
      title="Explorer+ required"
      message="Your account needs Explorer+ to use trip planning."
    />
  );
}
