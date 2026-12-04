import { View } from "react-native";
import { BrandHeader } from "@/components/brand-header";
import { TabHeader } from "@/components/tab-header";
import { ProfileFoundation } from "@/features/profile/profile-foundation";
import { SignInEntry } from "@/features/profile/sign-in-entry";
import { useAccount } from "@/lib/query/provider";

export default function Screen() {
  const { identity, restoring } = useAccount();
  if (!identity && !restoring) {
    return (
      <View style={{ flex: 1 }}>
        <SignInEntry />
        <BrandHeader overPhoto compact />
      </View>
    );
  }
  return (
    <TabHeader>
      <ProfileFoundation />
    </TabHeader>
  );
}
