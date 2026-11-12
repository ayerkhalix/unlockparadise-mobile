import { View } from "react-native";
import { router } from "expo-router";
import { Action } from "@/components/action";
import { StatusPanel } from "@/components/status-panel";
import { spacing } from "@/theme";
export default function LinkPreview() {
  return (
    <View style={{ padding: spacing.page, gap: spacing.md }}>
      <StatusPanel
        title="Open the account link in your browser"
        message="Complete confirmation or password recovery on the website, then sign in here."
      />
      <Action
        label="Go to sign in"
        onPress={() => router.replace("/sign-in")}
      />
    </View>
  );
}
