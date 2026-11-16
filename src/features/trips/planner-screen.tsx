import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreventRemove } from "expo-router";
import { useLayoutEffect, useRef, useState } from "react";
import {
  Alert,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import {
  getTrip,
  saveTrip,
  stopDraftSchema,
  tripIdSchema,
  type StopDraft,
  type Trip,
  type TripStop,
} from "@/lib/api/trips";
import { api, useAccount } from "@/lib/query/provider";
import { radius, spacing, typography, useAppTheme } from "@/theme";
import { TripAccess } from "./access";
import { itineraryLibraryKey } from "./library-screen";
import { dayStops, overlappingStops, tripDates, tripDayDate } from "./model";
import { StopCard, type StopEditor } from "./stop-card";

const tripKey = (owner: string, id: string) =>
  ["account", owner, "trips", "detail", id] as const;
type Draft = { original: Trip; items: Map<string, StopDraft> };
type ViewMode = "Itinerary" | "Schedule";

function Choice({
  selected,
  label,
  onPress,
  grow,
}: {
  selected: boolean;
  label: string;
  onPress: () => void;
  grow?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: selected ? colors.raised : colors.surface,
        opacity: pressed ? 0.7 : 1,
        paddingHorizontal: spacing.page,
        paddingVertical: spacing.md,
        minHeight: 48,
        flexGrow: grow ? 1 : 0,
        justifyContent: "center",
        borderRadius: radius.control,
        borderCurve: "continuous",
      })}
    >
      <Text
        style={{
          ...typography.label,
          textAlign: "center",
          color: selected ? colors.accent : colors.text,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Planner({ owner, latest }: { owner: string; latest: Trip }) {
  const client = useQueryClient();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const [draft, setDraft] = useState<Draft>();
  const [dayId, selectDay] = useState(latest.itinerary_days[0].id);
  const [mode, setMode] = useState<ViewMode>("Itinerary");
  const [editor, setEditor] = useState<StopEditor>();
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<{
    message: string;
    conflict?: boolean;
  }>();
  const [saved, setSaved] = useState(false);
  const active = useRef<AbortController | null>(null);
  useLayoutEffect(() => () => active.current?.abort(), []);

  const base = draft?.original ?? latest;
  const days = base.itinerary_days;
  const selectedDay = days.find((day) => day.id === dayId) ?? days[0];
  const conflict =
    !!draft && (failure?.conflict || latest.version !== base.version);
  const canSave =
    !!draft &&
    !conflict &&
    draft.items.size <= 50 &&
    [...draft.items.values()].every(
      (item) => stopDraftSchema.safeParse(item).success,
    );
  const current = draft
    ? {
        ...base,
        items: base.items.map((item) => ({
          ...item,
          ...draft.items.get(item.id),
        })),
      }
    : base;
  const overlaps = overlappingStops(current.items);
  const sections = (mode === "Schedule" ? days : [selectedDay]).map((day) => ({
    ...day,
    key: day.id,
    data: dayStops(current, day.id, mode === "Schedule"),
  }));

  function resetDraft() {
    setDraft(undefined);
    setEditor(undefined);
    setFailure(undefined);
  }

  function editStop(stop: TripStop, changes: Partial<StopDraft>) {
    if (active.current) return;
    setSaved(false);
    setDraft((previous) => {
      const original = previous?.original ?? base;
      const items = new Map(previous?.items);
      const savedStop = original.items.find((item) => item.id === stop.id)!;
      const next = {
        notes: stop.notes,
        start_time: stop.start_time,
        end_time: stop.end_time,
        ...items.get(stop.id),
        ...changes,
      };
      if (
        next.notes === savedStop.notes &&
        next.start_time === savedStop.start_time &&
        next.end_time === savedStop.end_time
      )
        items.delete(stop.id);
      else items.set(stop.id, next);
      return items.size ? { original, items } : undefined;
    });
  }

  async function save(afterSave?: () => void) {
    if (!draft || !canSave || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setSaving(true);
    setFailure(undefined);
    Keyboard.dismiss();
    const key = tripKey(owner, base.id);
    try {
      const result = await saveTrip(
        api,
        owner,
        draft.original,
        draft.items,
        controller.signal,
      );
      await client.cancelQueries({ queryKey: key, exact: true });
      if (controller.signal.aborted || !client.getQueryData(key)) return;
      client.setQueryData<Trip>(key, (cached) =>
        cached && cached.version > result.version ? cached : result,
      );
      void client.invalidateQueries({ queryKey: itineraryLibraryKey(owner) });
      resetDraft();
      setSaved(true);
      afterSave?.();
    } catch (error) {
      if (controller.signal.aborted) return;
      setFailure(
        error instanceof ApiError && error.status === 409
          ? {
              conflict: true,
              message:
                "This itinerary changed elsewhere. Your draft is still here.",
            }
          : { message: "Couldn’t confirm the save. Your draft is still here." },
      );
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  function continueWith(action: () => void) {
    if (active.current) return;
    if (!draft) {
      action();
      return;
    }
    Alert.alert(
      "You have unsaved changes",
      canSave
        ? "Save your edits before continuing."
        : "Review your edits before saving.",
      [
        { text: "Stay", style: "cancel" },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            resetDraft();
            action();
          },
        },
        ...(canSave
          ? [{ text: "Save changes", onPress: () => void save(action) }]
          : []),
      ],
    );
  }

  usePreventRemove(Boolean(draft), ({ repeat }) => continueWith(repeat));

  function openDay(id: string) {
    if (selectedDay.id === id && mode === "Itinerary") return;
    continueWith(() => {
      setEditor(undefined);
      selectDay(id);
      setMode("Itinerary");
    });
  }

  function reload() {
    Alert.alert(
      "Discard draft and reload?",
      "The latest itinerary will replace these edits.",
      [
        { text: "Stay", style: "cancel" },
        {
          text: "Discard and reload",
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                await client.refetchQueries(
                  { queryKey: tripKey(owner, base.id), exact: true },
                  { throwOnError: true },
                );
                resetDraft();
              } catch {
                setFailure({
                  conflict: true,
                  message:
                    "Couldn’t reload the itinerary. Your draft is still here.",
                });
              }
            })();
          },
        },
      ],
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <SectionList
        key={mode}
        sections={sections}
        keyExtractor={(stop) => stop.id}
        stickySectionHeadersEnabled={false}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: spacing.page,
          paddingBottom: spacing.xl,
        }}
        ListHeaderComponent={
          <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
            <View style={{ gap: spacing.xs }}>
              <EditorialTitle accessibilityRole="header" size="display">
                {base.title}
              </EditorialTitle>
              <Text style={{ ...typography.body, color: colors.muted }}>
                {[base.areas?.name, tripDates(base.start_date, base.end_date)]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
            <View
              accessibilityRole="tablist"
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: spacing.xs,
              }}
            >
              {(["Itinerary", "Schedule"] as const).map((view) => (
                <Choice
                  key={view}
                  label={view}
                  selected={mode === view}
                  grow
                  onPress={() => {
                    Keyboard.dismiss();
                    setEditor(undefined);
                    setMode(view);
                  }}
                />
              ))}
            </View>
            {mode === "Itinerary" && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: spacing.sm }}
              >
                <View
                  accessibilityRole="tablist"
                  style={{ flexDirection: "row", gap: spacing.sm }}
                >
                  {days.map((day) => (
                    <Choice
                      key={day.id}
                      label={`Day ${day.day_number}`}
                      selected={day.id === selectedDay.id}
                      onPress={() => openDay(day.id)}
                    />
                  ))}
                </View>
              </ScrollView>
            )}
            {mode === "Schedule" && (
              <View style={{ gap: spacing.xs }}>
                <EditorialTitle accessibilityRole="header" size="section">
                  Schedule
                </EditorialTitle>
                <Text style={{ ...typography.caption, color: colors.muted }}>
                  Palawan local time
                </Text>
              </View>
            )}
          </View>
        }
        renderSectionHeader={({ section: day }) => {
          const date = tripDayDate(base.start_date, day.day_number);
          return (
            <View style={{ gap: spacing.sm, marginBottom: spacing.sm }}>
              <Text
                accessibilityRole="header"
                style={{
                  ...typography.body,
                  fontWeight: "700",
                  color: colors.text,
                }}
              >
                Day {day.day_number}
                {date ? ` · ${date}` : ""}
              </Text>
              {!day.data.length && (
                <Text style={{ ...typography.body, color: colors.muted }}>
                  No stops planned.
                </Text>
              )}
            </View>
          );
        }}
        renderItem={({ item: stop, index, section }) => (
          <View style={{ marginBottom: spacing.sm }}>
            <StopCard
              stop={stop}
              number={index + 1}
              overlapping={overlaps.has(stop.id)}
              editor={mode === "Itinerary" ? editor : undefined}
              edit={mode === "Itinerary" ? setEditor : undefined}
              change={(changes) => editStop(stop, changes)}
              onEditDay={
                mode === "Schedule" ? () => openDay(section.id) : undefined
              }
            />
          </View>
        )}
        renderSectionFooter={() => <View style={{ height: spacing.md }} />}
        ListFooterComponent={
          saved ? (
            <Text
              accessibilityLiveRegion="polite"
              style={{ ...typography.label, color: colors.accent }}
            >
              Changes saved
            </Text>
          ) : undefined
        }
      />
      {!!draft && (
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.line,
            paddingHorizontal: spacing.page,
            paddingTop: spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            gap: spacing.sm,
          }}
        >
          <Text
            accessibilityLiveRegion="polite"
            style={{
              ...typography.label,
              color: failure || !canSave ? colors.danger : colors.muted,
            }}
          >
            {failure?.message ??
              (conflict
                ? "This itinerary changed elsewhere. Your draft is still here."
                : canSave
                  ? "Unsaved changes"
                  : "Review the note and visit time before saving.")}
          </Text>
          {conflict ? (
            <Action
              label="Reload itinerary"
              variant="secondary"
              onPress={reload}
            />
          ) : (
            <Action
              label={saving ? "Saving changes" : "Save changes"}
              busy={saving}
              disabled={!canSave}
              onPress={() => void save()}
            />
          )}
        </View>
      )}
    </View>
  );
}

function OwnedTrip({ owner, id }: { owner: string; id: string }) {
  const query = useQuery({
    queryKey: tripKey(owner, id),
    queryFn: ({ signal }) => getTrip(api, owner, id, signal),
    refetchOnMount: "always",
  });
  if (
    query.error instanceof ApiError &&
    [401, 403, 404].includes(query.error.status)
  )
    return (
      <StatusPanel
        title="Itinerary unavailable"
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  if (query.data) return <Planner owner={owner} latest={query.data} />;
  if (query.isPending)
    return (
      <StatusPanel
        title={
          query.isPaused ? "Connect to load the itinerary" : "Loading itinerary"
        }
        loading={!query.isPaused}
      />
    );
  return (
    <StatusPanel
      title="Couldn’t load the itinerary"
      onRetry={() => void query.refetch()}
    />
  );
}

export function TripPlannerScreen({
  id,
}: {
  id: string | string[] | undefined;
}) {
  const { verifiedOwner: owner, premium } = useAccount();
  const parsed = tripIdSchema.safeParse(id);
  if (!parsed.success) return <StatusPanel title="Itinerary unavailable" />;
  if (!owner || !premium || Platform.OS === "web") return <TripAccess />;
  return (
    <OwnedTrip key={`${owner}:${parsed.data}`} owner={owner} id={parsed.data} />
  );
}
