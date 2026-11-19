import { Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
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
    <View style={{ flexDirection: "row", gap: spacing.md }}>
      <View style={{ width: 24, alignItems: "center" }}>
        <View
          style={{
            position: "absolute",
            top: 18,
            bottom: -20,
            width: 1,
            backgroundColor: colors.accent,
            opacity: 0.35,
          }}
        />
        <View
          accessibilityLabel={`Stop ${number}`}
          style={{
            marginTop: 4,
            width: 24,
            height: 24,
            borderWidth: 2,
            borderColor: colors.accent,
            backgroundColor: colors.surface,
            borderRadius: radius.pill,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ ...typography.caption, color: colors.accent }}>
            {number}
          </Text>
        </View>
      </View>
      <View style={{ flex: 1, gap: spacing.sm }}>
        <Text
          style={{
            ...typography.label,
            color: colors.text,
            fontVariant: ["tabular-nums"],
          }}
        >
          {visitTime(stop)}
        </Text>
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
            <View style={{ width: 82, alignItems: "flex-start" }}>
              {!!stop.place?.image && (
                <View
                  style={{
                    width: 82,
                    borderRadius: radius.control,
                    overflow: "hidden",
                  }}
                  accessible={false}
                >
                  <TripPhoto
                    source={stop.place.image}
                    size={82}
                    label={title}
                  />
                </View>
              )}
            </View>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`View ${title}`}
                disabled={!stop.place_id && !stop.place?.id}
                onPress={() =>
                  router.push({
                    pathname: "/place/[id]",
                    params: {
                      id: stop.place_id ?? stop.place!.id!,
                      planner: "1",
                    },
                  })
                }
                style={{ minHeight: 48, justifyContent: "center" }}
              >
                <EditorialTitle size="card">{title}</EditorialTitle>
              </Pressable>
              {!!detail && (
                <Text style={{ ...typography.caption, color: colors.muted }}>
                  {detail}
                </Text>
              )}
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
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: spacing.xs,
              }}
            >
              {editing ? (
                <Action
                  label={
                    editing === "note"
                      ? "Close note editor"
                      : "Close time editor"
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
      </View>
    </View>
  );
}
