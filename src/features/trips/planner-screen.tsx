import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, usePreventRemove } from "expo-router";
import { useLayoutEffect, useRef, useState } from "react";
import {
  Alert,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TripBanner } from "./trip-banner";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import {
  getTrip,
  changeTrip,
  itineraryLibraryKey,
  saveTrip,
  stopDraftSchema,
  tripIdSchema,
  tripKey,
  type StopDraft,
  type Trip,
  type TripMutation,
  type TripStop,
} from "@/lib/api/trips";
import { api, useAccount } from "@/lib/query/provider";
import { radius, spacing, typography, useAppTheme } from "@/theme";
import { TripAccess } from "./access";
import { PlannerHint, usePlannerHelp } from "./planner-tips";
import { dayStops, overlappingStops, tripDayDate } from "./model";
import { StopCard, type StopEditor } from "./stop-card";
import { includesStop, TripDayChoices } from "./trip-destinations";
import { exportTrip } from "./trip-export";
import { confirmStructure } from "./trip-feedback";
import { TripRoute } from "./trip-route";

type Draft = { original: Trip; items: Map<string, StopDraft> };
type ViewMode = "Itinerary" | "Schedule" | "My route";

function Choice({
  selected,
  label,
  onPress,
  grow,
  date,
}: {
  selected: boolean;
  label: string;
  onPress: () => void;
  grow?: boolean;
  date?: string;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: grow
          ? selected
            ? colors.surface
            : "transparent"
          : selected
            ? colors.raised
            : "transparent",
        opacity: pressed ? 0.7 : 1,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        minHeight: date ? 64 : 48,
        flexGrow: grow ? 1 : 0,
        justifyContent: "center",
        borderRadius: grow ? radius.control - spacing.xs : radius.control,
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
      {date && (
        <Text
          style={{
            ...typography.caption,
            color: selected ? colors.accent : colors.muted,
            textAlign: "center",
          }}
        >
          {date}
        </Text>
      )}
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
  const [menuId, setMenuId] = useState<string>();
  const [moveDay, setMoveDay] = useState<string>();
  const [notice, setNotice] = useState("");
  const heights = useRef(new Map<string, number>());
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
  const stops = dayStops(current, selectedDay.id);
  const menuStop = stops.find(({ id }) => id === menuId);
  const help = usePlannerHelp(
    mode === "Schedule"
      ? []
      : [
          ...(base.area_id || base.areas?.id ? (["destination"] as const) : []),
          ...(days.length > 1 ? (["day"] as const) : []),
          ...(mode === "Itinerary" && stops.length > 1
            ? (["reorder"] as const)
            : []),
          ...(mode === "Itinerary" && stops.length ? (["edit"] as const) : []),
          ...(draft ? (["save"] as const) : []),
        ],
    saving || !!menuStop || !!failure || !!notice,
  );
  const sections = (mode === "Schedule" ? days : [selectedDay]).map((day) => ({
    ...day,
    key: day.id,
    data:
      mode === "My route" ? [] : dayStops(current, day.id, mode === "Schedule"),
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

  async function save(afterSave?: (confirmed: Trip) => void) {
    if (!draft || !canSave || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setSaving(true);
    setFailure(undefined);
    Keyboard.dismiss();
    const key = tripKey(owner, base.id);
    let confirmed: Trip | undefined;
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
      confirmed = result;
      void client.invalidateQueries({ queryKey: itineraryLibraryKey(owner) });
      resetDraft();
      setSaved(true);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (!(error instanceof ApiError))
        void client.invalidateQueries({ queryKey: key, exact: true });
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
    if (confirmed && !controller.signal.aborted) afterSave?.(confirmed);
  }

  function continueWith(action: (confirmed: Trip) => void) {
    if (active.current) return;
    if (!draft) {
      action(latest);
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
            action(latest);
          },
        },
        ...(canSave
          ? [{ text: "Save changes", onPress: () => void save(action) }]
          : []),
      ],
    );
  }

  usePreventRemove(Boolean(draft) || saving, ({ repeat }) =>
    continueWith(() => repeat()),
  );

  function openDay(id: string) {
    if (selectedDay.id === id && mode === "Itinerary") return;
    continueWith(() => {
      setEditor(undefined);
      selectDay(id);
      if (mode === "Schedule") setMode("Itinerary");
    });
  }

  async function run(confirmed: Trip, action: TripMutation | "export") {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const key = tripKey(owner, confirmed.id);
    setSaving(true);
    setNotice("");
    setSaved(false);
    setMenuId(undefined);
    setMoveDay(undefined);
    setEditor(undefined);
    try {
      if (action === "export") {
        await exportTrip(confirmed, controller.signal);
        return;
      }
      const changed = await changeTrip(
        api,
        owner,
        confirmed,
        action,
        controller.signal,
      );
      await client.cancelQueries({ queryKey: key, exact: true });
      if (controller.signal.aborted || !client.getQueryData(key)) return;
      client.setQueryData<Trip>(key, (cached) =>
        cached && cached.version > changed.version ? cached : changed,
      );
      void client.invalidateQueries({ queryKey: itineraryLibraryKey(owner) });
      if (action.action === "add_day")
        selectDay(changed.itinerary_days.at(-1)!.id);
      if (action.action === "delete_day") {
        const removed = confirmed.itinerary_days.findIndex(
          (day) => day.id === action.payload.day_id,
        );
        selectDay(
          changed.itinerary_days[
            Math.min(
              Math.max(0, removed - 1),
              changed.itinerary_days.length - 1,
            )
          ].id,
        );
      }
      confirmStructure();
    } catch (error) {
      if (controller.signal.aborted) return;
      setNotice(
        action === "export"
          ? "Couldn’t export this itinerary."
          : error instanceof ApiError
            ? error.message
            : "Couldn’t confirm this change. Try again.",
      );
      if (!(error instanceof ApiError) || error.status === 409)
        void client.invalidateQueries({ queryKey: key, exact: true });
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  function change(action: TripMutation | "export") {
    setMenuId(undefined);
    setMoveDay(undefined);
    continueWith((confirmed) => {
      if (action !== "export" && draft && latest.version !== base.version) {
        setNotice(
          "The itinerary changed. Review the latest stops and try again.",
        );
        return;
      }
      void run(confirmed, action);
    });
  }

  function confirmDeleteDay() {
    if (stops.length) {
      Alert.alert(
        `Delete Day ${selectedDay.day_number}?`,
        `This will remove ${stops.length} ${stops.length === 1 ? "stop" : "stops"} from the itinerary.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete day",
            style: "destructive",
            onPress: () =>
              change({
                action: "delete_day",
                payload: { day_id: selectedDay.id },
              }),
          },
        ],
      );
    } else
      change({ action: "delete_day", payload: { day_id: selectedDay.id } });
  }

  function reorder(id: string, target: number) {
    const original = stops.findIndex((stop) => stop.id === id);
    if (
      original < 0 ||
      target < 0 ||
      target >= stops.length ||
      target === original
    )
      return;
    const ids = stops.map((stop) => stop.id);
    ids.splice(original, 1);
    ids.splice(target, 0, id);
    change({
      action: "reorder",
      payload: { day_id: selectedDay.id, item_ids: ids },
    });
  }

  function drag(id: string, distance: number) {
    const index = stops.findIndex((stop) => stop.id === id);
    if (index < 0 || distance === 0) return;
    const direction = Math.sign(distance);
    const rowHeight = (stop: TripStop) => heights.current.get(stop.id) ?? 144;
    let remaining = Math.abs(distance);
    let target = index;
    for (let next = index + direction; stops[next]; next += direction) {
      const distanceBetween =
        (rowHeight(stops[target]) + rowHeight(stops[next])) / 2 + spacing.sm;
      if (remaining < distanceBetween / 2) break;
      remaining -= distanceBetween;
      target = next;
    }
    if (Math.abs(distance) > 24) reorder(id, target);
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
              <TripBanner trip={base} />
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: spacing.xs,
                }}
              >
                <Action
                  label="Edit trip"
                  displayLabel="Details"
                  variant="quiet"
                  trailingIcon="edit"
                  disabled={saving}
                  onPress={() =>
                    continueWith(() =>
                      router.push({
                        pathname: "/trip-form",
                        params: { id: base.id },
                      }),
                    )
                  }
                />
                <Action
                  label="Export"
                  variant="quiet"
                  trailingIcon="share"
                  disabled={saving}
                  onPress={() => change("export")}
                />
                {help.action}
              </View>
            </View>
            {!!notice && (
              <Text
                accessibilityLiveRegion="polite"
                style={{ ...typography.body, color: colors.danger }}
              >
                {notice}
              </Text>
            )}
            <View
              accessibilityRole="tablist"
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: spacing.xs,
                backgroundColor: colors.line,
                padding: spacing.xs,
                borderRadius: radius.control,
              }}
            >
              {(["Itinerary", "Schedule", "My route"] as const).map((view) => (
                <Choice
                  key={view}
                  label={view}
                  selected={mode === view}
                  grow
                  onPress={() => {
                    if (view === mode) return;
                    continueWith(() => {
                      Keyboard.dismiss();
                      setEditor(undefined);
                      setMode(view);
                    });
                  }}
                />
              ))}
            </View>
            {mode !== "Schedule" && (
              <View style={{ gap: spacing.sm }}>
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
                        date={
                          tripDayDate(base.start_date, day.day_number) ??
                          undefined
                        }
                        selected={day.id === selectedDay.id}
                        onPress={() => openDay(day.id)}
                      />
                    ))}
                    <Action
                      label="Add day"
                      variant="quiet"
                      disabled={saving || days.length >= 60}
                      onPress={() => change({ action: "add_day", payload: {} })}
                    />
                  </View>
                </ScrollView>
                <PlannerHint step={help.step} target="day" />
              </View>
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
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: spacing.sm,
                }}
              >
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
                {mode === "Itinerary" && days.length > 1 && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete Day ${day.day_number}`}
                    disabled={saving}
                    onPress={confirmDeleteDay}
                    style={{
                      minWidth: 48,
                      minHeight: 48,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon name="trash" size={17} color={colors.danger} />
                  </Pressable>
                )}
              </View>
              {mode !== "My route" && !day.data.length && (
                <Text style={{ ...typography.body, color: colors.muted }}>
                  No stops planned.
                </Text>
              )}
              {mode === "My route" && <TripRoute stops={stops} />}
            </View>
          );
        }}
        renderItem={({ item: stop, index, section }) => (
          <View
            style={{ marginBottom: spacing.sm, gap: spacing.sm }}
            onLayout={(event) =>
              heights.current.set(stop.id, event.nativeEvent.layout.height)
            }
          >
            {mode === "Itinerary" && index === 0 && (
              <>
                <PlannerHint step={help.step} target="reorder" />
                <PlannerHint step={help.step} target="edit" />
              </>
            )}
            <StopCard
              stop={stop}
              number={index + 1}
              overlapping={overlaps.has(stop.id)}
              editor={mode === "Itinerary" ? editor : undefined}
              edit={mode === "Itinerary" ? setEditor : undefined}
              change={(changes) => editStop(stop, changes)}
              menu={
                mode === "Itinerary"
                  ? {
                      disabled: saving,
                      onPress: () =>
                        continueWith(() => {
                          setMenuId(stop.id);
                          setMoveDay(undefined);
                        }),
                      onDrag:
                        stops.length > 1
                          ? (distance) => drag(stop.id, distance)
                          : undefined,
                    }
                  : undefined
              }
              onEditDay={
                mode === "Schedule" ? () => openDay(section.id) : undefined
              }
            />
          </View>
        )}
        renderSectionFooter={() => <View style={{ height: spacing.md }} />}
        ListFooterComponent={
          <View style={{ gap: spacing.md }}>
            {mode !== "Schedule" && (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: radius.card,
                  padding: spacing.md,
                  gap: spacing.sm,
                }}
              >
                <EditorialTitle accessibilityRole="header" size="card">
                  Explore your trip area
                </EditorialTitle>
                <PlannerHint step={help.step} target="destination" />
                {base.area_id || base.areas?.id ? (
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: spacing.sm,
                    }}
                  >
                    <Action
                      label="Explore options"
                      variant="quiet"
                      trailingIcon="compass"
                      disabled={saving}
                      onPress={() =>
                        continueWith(() =>
                          router.push({
                            pathname: "/trip-destinations",
                            params: {
                              id: base.id,
                              day: selectedDay.id,
                              mode: "explore",
                            },
                          }),
                        )
                      }
                    />
                  </View>
                ) : (
                  <Action
                    label="Choose a trip area"
                    variant="secondary"
                    disabled={saving}
                    onPress={() =>
                      continueWith(() =>
                        router.push({
                          pathname: "/trip-form",
                          params: { id: base.id },
                        }),
                      )
                    }
                  />
                )}
              </View>
            )}
            {saved && (
              <Text
                accessibilityLiveRegion="polite"
                style={{ ...typography.label, color: colors.accent }}
              >
                Changes saved
              </Text>
            )}
          </View>
        }
      />
      {!draft && mode !== "Schedule" && (
        <View
          style={{
            paddingHorizontal: spacing.page,
            paddingTop: spacing.sm,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderColor: colors.line,
          }}
        >
          <Action
            label="Add destination"
            trailingIcon="add"
            disabled={saving}
            onPress={() =>
              continueWith(() =>
                router.push({
                  pathname:
                    base.area_id || base.areas?.id
                      ? "/trip-destinations"
                      : "/trip-form",
                  params: { id: base.id, day: selectedDay.id, mode: "search" },
                }),
              )
            }
          />
        </View>
      )}
      <Modal
        visible={Boolean(menuStop)}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuId(undefined)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "rgba(0,0,0,0.36)",
          }}
        >
          <Pressable
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={{ flex: 1 }}
            onPress={() => setMenuId(undefined)}
          />
          <ScrollView
            accessibilityViewIsModal
            style={{
              maxHeight: "75%",
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.card,
              borderTopRightRadius: radius.card,
            }}
            contentContainerStyle={{
              padding: spacing.page,
              paddingBottom: insets.bottom + spacing.md,
              gap: spacing.sm,
            }}
          >
            {menuStop && (
              <>
                <EditorialTitle accessibilityRole="header" size="section">
                  {menuStop.place?.title ?? "Stop actions"}
                </EditorialTitle>
                {moveDay ? (
                  <>
                    <TripDayChoices
                      trip={base}
                      selected={moveDay}
                      onSelect={setMoveDay}
                    />
                    {moveDay !== selectedDay.id &&
                      includesStop(
                        base,
                        moveDay,
                        menuStop.place_id ?? menuStop.place?.id ?? "",
                      ) && (
                        <Text
                          style={{ ...typography.body, color: colors.muted }}
                        >
                          This destination is already on that day.
                        </Text>
                      )}
                    <Action
                      label="Confirm move"
                      disabled={
                        moveDay === selectedDay.id ||
                        includesStop(
                          base,
                          moveDay,
                          menuStop.place_id ?? menuStop.place?.id ?? "",
                        )
                      }
                      onPress={() =>
                        change({
                          action: "move",
                          payload: { item_id: menuStop.id, day_id: moveDay },
                        })
                      }
                    />
                  </>
                ) : (
                  <>
                    <Action
                      label="Move up"
                      variant="secondary"
                      disabled={stops[0]?.id === menuStop.id}
                      onPress={() =>
                        reorder(menuStop.id, stops.indexOf(menuStop) - 1)
                      }
                    />
                    <Action
                      label="Move down"
                      variant="secondary"
                      disabled={stops.at(-1)?.id === menuStop.id}
                      onPress={() =>
                        reorder(menuStop.id, stops.indexOf(menuStop) + 1)
                      }
                    />
                    <Action
                      label="Move to day"
                      variant="secondary"
                      disabled={days.length < 2}
                      onPress={() =>
                        setMoveDay(
                          days.find((day) => day.id !== selectedDay.id)?.id,
                        )
                      }
                    />
                    <Action
                      label="Remove stop"
                      variant="quiet"
                      trailingIcon="trash"
                      onPress={() => {
                        setMenuId(undefined);
                        Alert.alert(
                          "Remove this stop?",
                          "The stop and its note and time will be removed from this itinerary.",
                          [
                            { text: "Cancel", style: "cancel" },
                            {
                              text: "Remove stop",
                              style: "destructive",
                              onPress: () =>
                                change({
                                  action: "remove",
                                  payload: { item_id: menuStop.id },
                                }),
                            },
                          ],
                        );
                      }}
                    />
                  </>
                )}
                <Action
                  label="Close"
                  variant="quiet"
                  onPress={() => {
                    setMenuId(undefined);
                    setMoveDay(undefined);
                  }}
                />
              </>
            )}
          </ScrollView>
        </View>
      </Modal>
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
          <PlannerHint step={help.step} target="save" />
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
