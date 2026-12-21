import { useRouter } from "expo-router";
import { Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { StatusPanel } from "@/components/status-panel";
import { ExplorerPlusPreview } from "@/features/profile/explorer-plus-preview";
import { useAccount } from "@/lib/query/provider";
import { spacing } from "@/theme";

export function TripAccess({ inLibrary = false }: { inLibrary?: boolean }) {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const account = useAccount();
  if (Platform.OS === "web")
    return (
      <StatusPanel
        title="Plan in the mobile app"
        message="Open Unlock Paradise on your phone to access your itineraries."
      />
    );
  if (account.reconnecting && !account.verifiedOwner)
    return (
      <StatusPanel
        title="Itineraries unavailable"
        message="Reconnect to open your itineraries."
        onRetry={() => void account.retry()}
      />
    );
  if (
    account.restoring ||
    (account.identity && !account.verifiedOwner && account.checking)
  )
    return (
      <StatusPanel title="Loading itineraries" loading skeleton="itineraries" />
    );
  if (account.identity && !account.verifiedOwner)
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
  const preview = (
    <ExplorerPlusPreview feature="itineraries" guest={!account.identity} />
  );
  return inLibrary ? (
    <View style={{ padding: spacing.page }}>{preview}</View>
  ) : (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.page,
        paddingBottom: spacing.page + bottom,
      }}
    >
      {preview}
    </ScrollView>
  );
}
