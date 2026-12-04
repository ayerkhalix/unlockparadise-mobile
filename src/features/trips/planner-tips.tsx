import { useIsFocused } from "expo-router";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AppState, Keyboard, Text, View } from "react-native";
import { Action } from "@/components/action";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import Storage from "@/lib/startup/settings-storage";
import {
  createTutorialController,
  nextTutorialStep,
  type TutorialGuide,
} from "@/lib/tutorial/controller";
import { radius, spacing, useAppTheme } from "@/theme";

type PlannerStep =
  "create" | "destination" | "day" | "reorder" | "edit" | "save";
export const plannerGuide: TutorialGuide<PlannerStep> = {
  id: "planner",
  steps: [
    {
      key: "create",
      title: "Start an itinerary",
      text: "Choose an area and set travel dates or a flexible number of days. Use Trip notes for a description or reminders for the whole itinerary.",
    },
    {
      key: "destination",
      title: "Find your next stop",
      text: "Choose multiple destinations, then use My route to find the most efficient order to visit them.",
    },
    {
      key: "day",
      title: "Plan a day",
      text: "Choose a day to see its editable stops and map.",
    },
    {
      key: "reorder",
      title: "Change stop order",
      text: "Hold and drag the stop actions button, or tap it for Move up and Move down. Visit times stay in their slots.",
    },
    {
      key: "edit",
      title: "Add a note or time",
      text: "Use the controls on any stop to set a visit time or leave a note.",
    },
    {
      key: "save",
      title: "Save your edits",
      text: "Save changes confirms all of your note and time edits together.",
    },
  ],
};
export const plannerTips = createTutorialController(plannerGuide, Storage);
const initial = plannerTips.getSnapshot();

export function usePlannerHelp(available: PlannerStep[]) {
  const guide = useSyncExternalStore(
    plannerTips.subscribe,
    plannerTips.getSnapshot,
    () => initial,
  );
  const focused = useIsFocused();
  const { screenReader } = useAccessibilityPreferences();
  const [foreground, setForeground] = useState(
    AppState.currentState === "active",
  );
  const [keyboard, setKeyboard] = useState(false);
  useEffect(() => {
    void plannerTips.load();
  }, []);
  useEffect(() => {
    const state = AppState.addEventListener("change", (next) =>
      setForeground(next === "active"),
    );
    const show = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboard(true),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboard(false),
    );
    return () => {
      state.remove();
      show.remove();
      hide.remove();
    };
  }, []);
  useEffect(() => {
    if (!focused) return;
    return plannerTips.pause;
  }, [focused]);
  useEffect(() => {
    if (focused && (!foreground || screenReader)) plannerTips.pause();
  }, [focused, foreground, screenReader]);
  const eligible =
    focused && foreground && !screenReader && !keyboard && available.length > 0;
  const step =
    eligible && guide.session
      ? nextTutorialStep(plannerGuide, guide.session.seen, new Set(available))
      : undefined;
  return {
    step,
    action:
      eligible && guide.ready ? (
        <Action
          label={guide.session ? "Close planning help" : "Planning help"}
          variant="quiet"
          onPress={() =>
            guide.session
              ? plannerTips.pause()
              : plannerTips.start(
                  guide.progress.state !== "in-progress" ||
                    !nextTutorialStep(
                      plannerGuide,
                      guide.progress.seen,
                      new Set(available),
                    ),
                )
          }
        />
      ) : null,
  };
}

export function PlannerHint({
  step,
  target,
}: {
  step?: (typeof plannerGuide.steps)[number];
  target: PlannerStep;
}) {
  const { colors, typography } = useAppTheme();
  if (step?.key !== target) return null;
  return (
    <View
      style={{
        backgroundColor: colors.raised,
        borderRadius: radius.control,
        padding: spacing.md,
        gap: spacing.xs,
      }}
    >
      <Text
        accessibilityRole="header"
        style={{ ...typography.label, color: colors.text }}
      >
        {step.title}
      </Text>
      <Text style={{ ...typography.body, color: colors.muted }}>
        {step.text}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>
        <Action
          label="Got it"
          variant="quiet"
          onPress={() => plannerTips.acknowledge(step.key)}
        />
        <Action label="Skip tips" variant="quiet" onPress={plannerTips.skip} />
      </View>
    </View>
  );
}
