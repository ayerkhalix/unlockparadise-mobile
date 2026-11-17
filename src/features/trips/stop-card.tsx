import { Text, TextInput, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import type { StopDraft, TripStop } from "@/lib/api/trips";
import { radius, spacing, typography, useAppTheme } from "@/theme";
import { visitTime } from "./model";
import { TimeEditor } from "./time-editor";
import { TripPhoto } from "./trip-photo";
import { StopHandle } from "./stop-handle";

export type StopEditor = { id: string; kind: "note" | "time" };

export function StopCard({
  stop,
  number,
  overlapping,
  editor,
  edit,
  change,
  onEditDay,
  menu,
}: {
  stop: TripStop;
  number: number;
  overlapping: boolean;
  editor?: StopEditor;
  edit?: (editor?: StopEditor) => void;
  change?: (changes: Partial<StopDraft>) => void;
  onEditDay?: () => void;
  menu?: {
    disabled: boolean;
    onPress: () => void;
    onDrag?: (distance: number) => void;
  };
}) {
  const { colors } = useAppTheme();
  const title = stop.place?.title ?? "Destination unavailable";
  const detail = [stop.place?.category, stop.place?.area]
    .filter(Boolean)
    .join(" · ");
  const editing = editor?.id === stop.id ? editor.kind : undefined;
  const translation = useSharedValue(0);
  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translation.value }],
    opacity: translation.value ? 0.86 : 1,
  }));

  return (
    <Animated.View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          borderCurve: "continuous",
          padding: spacing.md,
          gap: spacing.sm,
        },
        dragStyle,
      ]}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          gap: spacing.md,
        }}
      >
        <View style={{ width: 56, alignItems: "flex-start" }}>
          {!!stop.place?.image && (
            <View
              style={{
                width: 56,
                borderRadius: radius.control,
                overflow: "hidden",
              }}
              accessible={false}
            >
              <TripPhoto source={stop.place.image} size={56} label={title} />
            </View>
          )}
          <View
            style={{
              position: stop.place?.image ? "absolute" : "relative",
              minWidth: 28,
              minHeight: 28,
              paddingHorizontal: spacing.xs,
              borderRadius: radius.pill,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: colors.raised,
            }}
          >
            <Text
              accessibilityLabel={`Stop ${number}`}
              style={{ ...typography.label, color: colors.accent }}
            >
              {number}
            </Text>
          </View>
        </View>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <EditorialTitle size="card">{title}</EditorialTitle>
          {!!detail && (
            <Text style={{ ...typography.caption, color: colors.muted }}>
              {detail}
            </Text>
          )}
          <Text
            style={{
              ...typography.label,
              color: colors.accent,
              fontVariant: ["tabular-nums"],
            }}
          >
            {visitTime(stop)}
          </Text>
        </View>
        {menu && (
          <StopHandle title={title} translation={translation} {...menu} />
        )}
      </View>
      {overlapping && (
        <Text style={{ ...typography.caption, color: colors.gold }}>
          Overlaps another visit
        </Text>
      )}
      {!!stop.notes.trim() && editing !== "note" && (
        <Text selectable style={{ ...typography.body, color: colors.text }}>
          {stop.notes}
        </Text>
      )}
      {editing === "note" && change && (
        <TextInput
          accessibilityLabel={`Note for ${title}`}
          multiline
          autoFocus
          maxLength={Math.max(2000, stop.notes.length)}
          onChangeText={(notes) => change({ notes })}
          placeholder="Write a note"
          placeholderTextColor={colors.muted}
          defaultValue={stop.notes}
          style={{
            ...typography.body,
            color: colors.text,
            minHeight: 88,
            borderWidth: 1,
            borderColor: colors.line,
            borderRadius: radius.control,
            padding: spacing.md,
            textAlignVertical: "top",
          }}
        />
      )}
      {editing === "time" && change && (
        <TimeEditor draft={stop} onChange={change} />
      )}
      {edit && (
        <View
          style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}
        >
          {editing ? (
            <Action
              label={
                editing === "note" ? "Close note editor" : "Close time editor"
              }
              variant="quiet"
              onPress={() => edit()}
            />
          ) : (
            <>
              <Action
                label={stop.notes.trim() ? "Edit note" : "Add note"}
                variant="quiet"
                trailingIcon="edit"
                onPress={() => edit({ id: stop.id, kind: "note" })}
              />
              <Action
                label={stop.start_time ? "Edit time" : "Set time"}
                variant="quiet"
                trailingIcon="clock"
                onPress={() => edit({ id: stop.id, kind: "time" })}
              />
            </>
          )}
        </View>
      )}
      {onEditDay && (
        <Action
          label="Edit this day"
          variant="quiet"
          style={{ alignSelf: "flex-start" }}
          trailingIcon="chevron"
          onPress={onEditDay}
        />
      )}
    </Animated.View>
  );
}
