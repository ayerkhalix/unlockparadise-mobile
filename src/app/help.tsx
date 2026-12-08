import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { WebsiteAction } from "@/features/profile/website-action";
import { useWelcome, welcomeStore } from "@/lib/startup/welcome-store";
import { spacing } from "@/theme";

export default function Help() {
  const { bottom } = useSafeAreaInsets();
  const [opening, setOpening] = useState(false);
  const { replay } = useWelcome();
  useEffect(() => {
    if (!opening || !replay) return;
    const frame = requestAnimationFrame(() => {
      setOpening(false);
      router.push("/welcome-tour");
    });
    return () => cancelAnimationFrame(frame);
  }, [opening, replay]);
  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.page,
        paddingBottom: spacing.page + bottom,
        gap: spacing.md,
      }}
    >
      <Action
        label="Welcome tour"
        variant="secondary"
        trailingIcon="chevron"
        busy={opening}
        onPress={() => {
          welcomeStore.beginReplay();
          setOpening(true);
        }}
      />
      <WebsiteAction label="Contact support" destination="/contact/" />
      <WebsiteAction label="Privacy policy" destination="/privacy-policy/" />
      <WebsiteAction label="Terms of service" destination="/terms/" />
      <WebsiteAction label="Refund policy" destination="/refunds/" />
    </ScrollView>
  );
}
