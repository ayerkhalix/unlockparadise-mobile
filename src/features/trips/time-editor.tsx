import { useState } from "react";
import { Text, View } from "react-native";
import { Action } from "@/components/action";
import type { StopDraft } from "@/lib/api/trips";
import { spacing, useAppTheme } from "@/theme";
import { clockLabel, timeError } from "./model";
import { ClockPicker } from "./clock-picker";

type TimeField = "start_time" | "end_time";
const labels = { start_time: "Start time", end_time: "End time" };

export function TimeEditor({
  draft,
  onChange,
}: {
  draft: StopDraft;
  onChange: (changes: Partial<StopDraft>) => void;
}) {
  const { colors, typography } = useAppTheme();
  const [field, setField] = useState<TimeField>();
  const error = timeError(draft.start_time, draft.end_time);
  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={{ ...typography.caption, color: colors.muted }}>
        Palawan local time
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        {(["start_time", "end_time"] as const).map((key) => (
          <Action
            key={key}
            variant="secondary"
            trailingIcon="clock"
            style={{ flexGrow: 1 }}
            label={
              draft[key]
                ? `${labels[key]} · ${clockLabel(draft[key])}`
                : labels[key]
            }
            onPress={() => setField(key)}
          />
        ))}
      </View>
      {field && (
        <ClockPicker
          key={field}
          title={labels[field]}
          value={draft[field] ?? (field === "start_time" ? "09:00" : "10:00")}
          onConfirm={(value) => {
            onChange({ [field]: value });
            setField(undefined);
          }}
          onClose={() => setField(undefined)}
        />
      )}
      {!!(draft.start_time || draft.end_time) && (
        <Action
          label="Make flexible"
          variant="quiet"
          style={{ alignSelf: "flex-start" }}
          onPress={() => {
            setField(undefined);
            onChange({ start_time: null, end_time: null });
          }}
        />
      )}
      {!!error && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ ...typography.caption, color: colors.danger }}
        >
          {error}
        </Text>
      )}
    </View>
  );
}
