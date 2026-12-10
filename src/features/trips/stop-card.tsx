import { Keyboard, Text, TextInput, View } from "react-native";
import { Image, type ImageRef } from "expo-image";
import { Pressable } from "react-native-gesture-handler";
import { type ReactNode } from "react";
import { router } from "expo-router";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import type { StopDraft, TripStop } from "@/lib/api/trips";
import { radius, spacing, useAppTheme } from "@/theme";
import { visitTime } from "./model";
import { TimeEditor } from "./time-editor";
import { TripPhoto } from "./trip-photo";

export type StopEditor = { id: string; kind: "note" | "time" };

export function StopCard({
  stop,
  number,
  overlapping,
  editor,
  edit,
  change,
  onEditDay,
  dragHandle,
  menu,
  previewImage,
  onPreviewPainted,
}: {
  stop: TripStop;
  number: number;
  overlapping: boolean;
  editor?: StopEditor;
  edit?: (editor?: StopEditor) => void;
  change?: (changes: Partial<StopDraft>) => void;
  onEditDay?: () => void;
  dragHandle?: ReactNode;
  previewImage?: number | ImageRef;
  onPreviewPainted?: () => void;
  menu?: {
    disabled: boolean;
    onPress: () => void;
  };
}) {
  const { colors, typography } = useAppTheme();
  const title = stop.place?.title ?? "Destination unavailable";
  const placeId = stop.place_id ?? stop.place?.id;
  const detail = [stop.place?.category, stop.place?.area]
    .filter(Boolean)
    .join(" · ");
  const editing = editor?.id === stop.id ? editor.kind : undefined;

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
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.sm,
          }}
        >
          <Text
            style={{
              ...typography.label,
              color: colors.text,
              fontVariant: ["tabular-nums"],
              flexShrink: 1,
            }}
          >
            {visitTime(stop)}
          </Text>
          {dragHandle}
        </View>
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.card,
            borderCurve: "continuous",
            padding: spacing.md,
            gap: spacing.sm,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: spacing.md,
            }}
          >
            <View style={{ width: 82, alignItems: "flex-start" }}>
              {(!!previewImage || !!stop.place?.image) && (
                <View
                  style={{
                    width: 82,
                    borderRadius: radius.control,
                    overflow: "hidden",
                  }}
                  accessible={false}
                >
                  {previewImage ? (
                    <Image
                      source={previewImage}
                      cachePolicy="memory"
                      contentFit="cover"
                      accessible={false}
                      style={{ width: 82, height: 82 }}
                      onDisplay={onPreviewPainted}
                      onError={onPreviewPainted}
                    />
                  ) : stop.place?.image ? (
                    <TripPhoto
                      source={stop.place.image}
                      size={82}
                      label={title}
                    />
                  ) : null}
                </View>
              )}
            </View>
            <View style={{ flex: 1, gap: spacing.xs }}>
              {placeId ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`View ${title}`}
                  onPress={() =>
                    router.push({
                      pathname: "/place/[id]",
                      params: { id: placeId, planner: "1" },
                    })
                  }
                  style={{ minHeight: 48, justifyContent: "center" }}
                >
                  <EditorialTitle size="card">{title}</EditorialTitle>
                </Pressable>
              ) : (
                <View style={{ minHeight: 48, justifyContent: "center" }}>
                  <EditorialTitle size="card">{title}</EditorialTitle>
                </View>
              )}
              {!!detail && (
                <Text style={{ ...typography.caption, color: colors.muted }}>
                  {detail}
                </Text>
              )}
            </View>
            {menu && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Stop actions for ${title}`}
                disabled={menu.disabled}
                onPress={menu.onPress}
                style={({ pressed }) => ({
                  width: 44,
                  height: 44,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <Icon name="more" size={18} color={colors.muted} />
              </Pressable>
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
                  label="Done"
                  variant="quiet"
                  onPress={() => {
                    Keyboard.dismiss();
                    edit();
                  }}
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
              label="Edit"
              variant="quiet"
              style={{ alignSelf: "flex-start" }}
              trailingIcon="chevron"
              onPress={onEditDay}
            />
          )}
        </View>
      </View>
    </View>
  );
}
