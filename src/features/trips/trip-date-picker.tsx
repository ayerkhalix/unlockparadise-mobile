import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Action } from "@/components/action";
import { BrandedWindow } from "@/components/branded-window";
import { RoundAction } from "@/components/round-action";
import { radius, useAppTheme } from "@/theme";

const monthLabel = new Intl.DateTimeFormat("en-PH", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const dayLabel = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "full",
  timeZone: "UTC",
});
const shortDate = new Intl.DateTimeFormat("en-PH", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const todayInPalawan = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Manila",
});
const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function today() {
  const fields = Object.fromEntries(
    todayInPalawan
      .formatToParts(new Date())
      .map(({ type, value }) => [type, value]),
  );
  return `${fields.year}-${fields.month}-${fields.day}`;
}

export function TripDatePicker({
  title,
  value,
  onClose,
  onConfirm,
}: {
  title: string;
  value: string | null;
  onClose: () => void;
  onConfirm: (day: string) => void;
}) {
  const { colors, typography } = useAppTheme();
  const [selected, setSelected] = useState(value ?? today);
  const [month, setMonth] = useState(
    () => new Date(`${selected.slice(0, 7)}-01T00:00:00Z`),
  );
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const firstDay = month.getUTCDay();
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const weeks = Math.ceil((firstDay + days) / 7);

  return (
    <BrandedWindow title={title} onClose={onClose}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <RoundAction
          icon="back"
          label="Previous month"
          onPress={() => setMonth(new Date(Date.UTC(year, monthIndex - 1, 1)))}
        />
        <Text
          accessibilityLiveRegion="polite"
          style={{
            ...typography.bodyStrong,
            flex: 1,
            textAlign: "center",
            color: colors.text,
          }}
        >
          {monthLabel.format(month)}
        </Text>
        <RoundAction
          icon="chevron"
          label="Next month"
          onPress={() => setMonth(new Date(Date.UTC(year, monthIndex + 1, 1)))}
        />
      </View>
      <View style={{ flexDirection: "row" }}>
        {weekdays.map((day) => (
          <Text
            key={day}
            style={{
              ...typography.captionStrong,
              flex: 1,
              textAlign: "center",
              color: colors.muted,
            }}
          >
            {day}
          </Text>
        ))}
      </View>
      <View>
        {Array.from({ length: weeks }, (_, week) => (
          <View key={week} style={{ flexDirection: "row" }}>
            {weekdays.map((_, index) => {
              const day = week * 7 + index - firstDay + 1;
              if (day < 1 || day > days)
                return <View key={index} style={{ flex: 1 }} />;
              const date = new Date(Date.UTC(year, monthIndex, day));
              const iso = date.toISOString().slice(0, 10);
              const active = selected === iso;
              return (
                <Pressable
                  key={index}
                  accessibilityRole="button"
                  accessibilityLabel={dayLabel.format(date)}
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelected(iso)}
                  style={({ pressed }) => ({
                    flex: 1,
                    minHeight: 44,
                    justifyContent: "center",
                    alignItems: "center",
                    borderRadius: radius.control,
                    backgroundColor: active
                      ? colors.action
                      : pressed
                        ? colors.raised
                        : "transparent",
                  })}
                >
                  <Text
                    style={{
                      ...typography.label,
                      color: active ? colors.onAction : colors.text,
                    }}
                  >
                    {day}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <Action
        label="Use date"
        displayLabel={`Use ${shortDate.format(new Date(`${selected}T00:00:00Z`))}`}
        onPress={() => onConfirm(selected)}
      />
    </BrandedWindow>
  );
}
