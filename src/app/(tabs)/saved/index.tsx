import { TabHeader } from "@/components/tab-header";
import { SavedScreen } from "@/features/saved/saved-screen";

export default function Screen() {
  return (
    <TabHeader>
      <SavedScreen />
    </TabHeader>
  );
}
