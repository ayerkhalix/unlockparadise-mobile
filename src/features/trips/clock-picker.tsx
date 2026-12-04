import { useState } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { Action } from "@/components/action";
import { BrandedWindow } from "@/components/branded-window";
import { RoundAction } from "@/components/round-action";
import { radius, spacing, useAppTheme } from "@/theme";

const ticks = Array.from({ length: 12 }, (_, index) => index);
const digits = (value: number) => String(value).padStart(2, "0");

export function ClockPicker({
  title,
  value,
  onClose,
  onConfirm,
}: {
  title: string;
  value: string;
  onClose: () => void;
  onConfirm: (time: string) => void;
}) {
  const { colors, typography } = useAppTheme();
  const { width } = useWindowDimensions();
  const [hour24, setHour24] = useState(Number(value.slice(0, 2)));
  const [minute, setMinute] = useState(Number(value.slice(3, 5)));
  const [part, setPart] = useState<"hour" | "minute">("hour");
  const pm = hour24 >= 12;
  const hour = hour24 % 12;
  const diameter = Math.min(256, width - 4 * spacing.md);
  const center = diameter / 2;
  const tickRadius = center - 25;
  const tickAngle = (part === "hour" ? hour : minute / 5) * 30;
  const hand = tickRadius - 19;
  const adjustMinutes = (amount: number) => {
    const next = (hour24 * 60 + minute + amount + 1440) % 1440;
    setHour24(Math.floor(next / 60));
    setMinute(next % 60);
  };

  return (
    <BrandedWindow title={title} onClose={onClose}>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.xs,
        }}
      >
        <Action
          label={`Hour, ${hour || 12}`}
          displayLabel={digits(hour || 12)}
          variant={part === "hour" ? "primary" : "secondary"}
          selected={part === "hour"}
          onPress={() => setPart("hour")}
        />
        <Text style={{ ...typography.bodyStrong, color: colors.muted }}>:</Text>
        <Action
          label={`Minute, ${digits(minute)}`}
          displayLabel={digits(minute)}
          variant={part === "minute" ? "primary" : "secondary"}
          selected={part === "minute"}
          onPress={() => setPart("minute")}
        />
        <Action
          label="AM"
          variant="quiet"
          selected={!pm}
          onPress={() => setHour24(hour)}
        />
        <Action
          label="PM"
          variant="quiet"
          selected={pm}
          onPress={() => setHour24(hour + 12)}
        />
      </View>
      <View
        style={{
          alignSelf: "center",
          width: diameter,
          height: diameter,
          borderRadius: radius.pill,
          backgroundColor: colors.raised,
        }}
      >
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: center - hand,
            left: center - 1,
            height: hand,
            width: 2,
            backgroundColor: colors.accent,
            transformOrigin: "center bottom",
            transform: [{ rotate: `${tickAngle}deg` }],
          }}
        />
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: center - 4,
            left: center - 4,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.accent,
          }}
        />
        {ticks.map((index) => {
          const angle = (index * Math.PI) / 6;
          const active =
            part === "hour" ? index === hour : index * 5 === minute;
          const label =
            part === "hour" ? String(index || 12) : digits(index * 5);
          return (
            <Pressable
              key={index}
              accessibilityRole="button"
              accessibilityLabel={
                part === "hour" ? `${label} o’clock` : `${label} minutes`
              }
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (part === "minute") setMinute(index * 5);
                else {
                  setHour24(index + (pm ? 12 : 0));
                  setPart("minute");
                }
              }}
              style={({ pressed }) => ({
                position: "absolute",
                left: center + Math.sin(angle) * tickRadius - 22,
                top: center - Math.cos(angle) * tickRadius - 22,
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: active
                  ? colors.action
                  : pressed
                    ? colors.surface
                    : "transparent",
              })}
            >
              <Text
                style={{
                  ...typography.labelStrong,
                  color: active ? colors.onAction : colors.text,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {part === "minute" && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: spacing.sm,
          }}
        >
          <RoundAction
            icon="subtract"
            label="One minute earlier"
            onPress={() => adjustMinutes(-1)}
          />
          <Text
            accessibilityLiveRegion="polite"
            style={{ ...typography.label, color: colors.muted }}
          >
            {digits(minute)} minutes
          </Text>
          <RoundAction
            icon="add"
            label="One minute later"
            onPress={() => adjustMinutes(1)}
          />
        </View>
      )}
      <Action
        label="Use time"
        onPress={() => onConfirm(`${digits(hour24)}:${digits(minute)}`)}
      />
    </BrandedWindow>
  );
}
