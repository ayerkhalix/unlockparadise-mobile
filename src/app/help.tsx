import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView } from "react-native";
import { Action } from "@/components/action";
import { useWelcome, welcomeStore } from "@/lib/startup/welcome-store";
import { spacing } from "@/theme";

export default function Help() {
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
      contentContainerStyle={{ padding: spacing.page, gap: spacing.md }}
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
      <Action
        label="Feature tips"
        variant="secondary"
        trailingIcon="chevron"
        onPress={() => router.push("/feature-tips")}
      />
    </ScrollView>
  );
}
