import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { Platform, Text, View } from "react-native";
import { Action } from "@/components/action";
import type { StopDraft } from "@/lib/api/trips";
import { spacing, useAppTheme } from "@/theme";
import { clockLabel, timeError } from "./model";

type TimeField = "start_time" | "end_time";
const labels = { start_time: "Start time", end_time: "End time" };
const utc = Platform.OS === "ios";

function pickerDate(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  // Use a fixed date. Only the displayed clock fields are visit data.
  return utc
    ? new Date(Date.UTC(2026, 0, 15, hour, minute))
    : new Date(2026, 0, 15, hour, minute);
}

function clockTime(date: Date) {
  const hour = utc ? date.getUTCHours() : date.getHours();
  const minute = utc ? date.getUTCMinutes() : date.getMinutes();
  return [hour, minute]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

export function TimeEditor({
  draft,
  onChange,
}: {
  draft: StopDraft;
  onChange: (changes: Partial<StopDraft>) => void;
}) {
  const { colors, scheme, typography } = useAppTheme();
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
        <>
          {utc && (
            <Text style={{ ...typography.label, color: colors.text }}>
              {labels[field]}
            </Text>
          )}
          <DateTimePicker
            key={field}
            value={pickerDate(
              draft[field] ?? (field === "start_time" ? "09:00" : "10:00"),
            )}
            mode="time"
            display={utc ? "spinner" : "default"}
            presentation="dialog"
            themeVariant={scheme}
            accentColor={colors.accent}
            locale="en_US"
            timeZoneName="UTC"
            is24Hour={false}
            onValueChange={(_, date) => {
              onChange({ [field]: clockTime(date) });
              if (!utc) setField(undefined);
            }}
            onDismiss={() => setField(undefined)}
          />
          {utc && (
            <Action
              label={`Use ${labels[field].toLowerCase()}`}
              variant="quiet"
              onPress={() => {
                if (!draft[field])
                  onChange({
                    [field]: field === "start_time" ? "09:00" : "10:00",
                  });
                setField(undefined);
              }}
            />
          )}
        </>
      )}
      {!!(draft.start_time || draft.end_time) && (
        <Action
          label="Clear time"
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
