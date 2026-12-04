import { SafeAreaView } from "react-native-safe-area-context";
import { SavedScreen } from "@/features/saved/saved-screen";

export default function PortfolioRoute() {
  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
      <SavedScreen kind="portfolio" />
    </SafeAreaView>
  );
}
