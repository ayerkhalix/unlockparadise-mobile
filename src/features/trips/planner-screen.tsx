import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, usePreventRemove } from "expo-router";
import { useLayoutEffect, useRef, useState } from "react";
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TripBanner } from "./trip-banner";
import { Action } from "@/components/action";
import { useAppDialog } from "@/components/app-dialog";
import { EditorialTitle } from "@/components/editorial-title";
import { FeatureHelp } from "@/components/feature-help";
import { Icon } from "@/components/icon";
import { RoundAction } from "@/components/round-action";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import {
  getTrip,
  includesStop,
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
import { radius, spacing, useAppTheme } from "@/theme";
import { TripAccess } from "./access";
import { dayStops, overlappingStops, tripDayDate, visitTime } from "./model";
import { useTripReminderOffer } from "@/features/notifications/trip-reminder-offer";
import { SortableStopDay } from "./sortable-stops";
import { SortableDays } from "./sortable-days";
import { StopCard, type StopEditor } from "./stop-card";
import { TripDayChoices } from "./trip-destinations";
import { AddDestinationPanel } from "./add-destination-panel";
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
  onLongPress,
  moveEarlier,
  moveLater,
}: {
  selected: boolean;
  label: string;
  onPress: () => void;
  grow?: boolean;
  date?: string;
  onLongPress?: () => void;
  moveEarlier?: () => void;
  moveLater?: () => void;
}) {
  const { colors, typography } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      aria-selected={selected}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityActions={[
        ...(onLongPress ? [{ name: "longpress", label: "Day options" }] : []),
        ...(moveEarlier
          ? [{ name: "moveEarlier", label: "Move day earlier" }]
          : []),
        ...(moveLater ? [{ name: "moveLater", label: "Move day later" }] : []),
      ]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === "longpress") onLongPress?.();
        if (nativeEvent.actionName === "moveEarlier") moveEarlier?.();
        if (nativeEvent.actionName === "moveLater") moveLater?.();
      }}
      style={({ pressed }) => ({
        backgroundColor: selected ? colors.raised : "transparent",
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
          ...(selected ? typography.labelStrong : typography.label),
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

function Planner({
  owner,
  latest,
  initialDay,
  initialStop,
  addedStop,
  paused,
}: {
  owner: string;
  latest: Trip;
  initialDay?: string;
  initialStop?: string;
  addedStop?: boolean;
  paused: boolean;
}) {
  const showDialog = useAppDialog();
  const client = useQueryClient();
  const insets = useSafeAreaInsets();
  const { colors, typography } = useAppTheme();
  const [draft, setDraft] = useState<Draft>();
  const reminder = useTripReminderOffer(owner, latest, !paused);
  const [dayId, selectDay] = useState(
    () =>
      latest.itinerary_days.find((day) => day.id === initialDay)?.id ??
      latest.itinerary_days[0].id,
  );
  const [heldDay, setHeldDay] = useState<string>();
  const [mode, setMode] = useState<ViewMode>("Itinerary");
  const [notesExpanded, setNotesExpanded] = useState(false);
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
  const active = useRef<AbortController | null>(null);
  useLayoutEffect(() => () => active.current?.abort(), []);

  const base = draft?.original ?? latest;
  const notes = base.notes?.trim();
  const days = base.itinerary_days;
  const canReorderDays = !!base.capabilities?.reorder_days && days.length > 1;
  const selectedDay = days.find((day) => day.id === dayId) ?? days[0];
  const conflict =
    !!draft && (failure?.conflict || latest.version !== base.version);
  const canSave =
    !paused &&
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
  const reminderStop = initialStop
    ? stops.find((stop) => stop.id === initialStop)
    : undefined;
  const menuStop = stops.find(({ id }) => id === menuId);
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
    showDialog(
      "Unsaved changes",
      undefined,
      [
        { text: "Keep editing", style: "cancel" },
        {
          text: "Discard changes",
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
      true,
    );
  }

  usePreventRemove(
    Boolean(draft) || saving || reminder.available,
    ({ repeat }) =>
      continueWith(() => {
        repeat();
        if (reminder.available) void reminder.offer();
      }),
  );

  function openDay(id: string) {
    setHeldDay(undefined);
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
      if (
        action.action === "delete_day" &&
        selectedDay.id === action.payload.day_id
      ) {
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
      return true;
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

  function confirmDeleteDay(day: Trip["itinerary_days"][number]) {
    setHeldDay(undefined);
    const count = base.items.filter(({ day_id }) => day_id === day.id).length;
    showDialog(
      `Delete Day ${day.day_number}?`,
      count
        ? `This will remove ${count} ${count === 1 ? "stop" : "stops"} from the itinerary.`
        : undefined,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete day",
          style: "destructive",
          onPress: () =>
            change({ action: "delete_day", payload: { day_id: day.id } }),
        },
      ],
      true,
    );
  }

  async function reorderDays(id: string, target: number) {
    const original = days.findIndex((day) => day.id === id);
    if (
      !canReorderDays ||
      saving ||
      draft ||
      editor ||
      original < 0 ||
      target < 0 ||
      target >= days.length ||
      original === target
    )
      return false;
    const dayIds = days.map((day) => day.id);
    dayIds.splice(original, 1);
    dayIds.splice(target, 0, id);
    setHeldDay(undefined);
    return !!(await run(base, {
      action: "reorder_days",
      payload: { day_ids: dayIds },
    }));
  }

  function stopOrder(id: string, target: number): TripMutation | undefined {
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
    return {
      action: "reorder",
      payload: { day_id: selectedDay.id, item_ids: ids },
    };
  }

  function reorder(id: string, target: number) {
    const action = stopOrder(id, target);
    if (action) change(action);
  }

  function openStopActions(id: string) {
    continueWith(() => {
      setMenuId(id);
      setMoveDay(undefined);
    });
  }

  function reload() {
    showDialog(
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

  const addDay = (
    <Action
      label="Add day"
      variant="quiet"
      disabled={saving || days.length >= 60}
      onPress={() => change({ action: "add_day", payload: {} })}
    />
  );
  function renderDay(id: string) {
    const index = days.findIndex((item) => item.id === id);
    const day = days[index];
    if (!day) return null;
    const canMove = canReorderDays && !saving && !draft && !editor;
    return (
      <View key={id} style={{ position: "relative" }}>
        <Choice
          label={`Day ${day.day_number}`}
          date={tripDayDate(base.start_date, day.day_number) ?? undefined}
          selected={id === selectedDay.id}
          onPress={() => openDay(id)}
          onLongPress={
            days.length > 1 && !saving ? () => setHeldDay(id) : undefined
          }
          moveEarlier={
            canMove && index > 0
              ? () => void reorderDays(id, index - 1)
              : undefined
          }
          moveLater={
            canMove && index < days.length - 1
              ? () => void reorderDays(id, index + 1)
              : undefined
          }
        />
        {heldDay === id && days.length > 1 && !saving && (
          <RoundAction
            icon="close"
            label={`Delete Day ${day.day_number}`}
            color={colors.danger}
            style={{
              position: "absolute",
              top: -4,
              right: -9,
              transform: [{ scale: 0.68 }],
              backgroundColor: colors.surface,
            }}
            onPress={() => confirmDeleteDay(day)}
          />
        )}
      </View>
    );
  }

  const plannerHeader = (
    <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          borderCurve: "continuous",
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.line,
          overflow: "hidden",
        }}
      >
        {mode === "Schedule" ? (
          <EditorialTitle size="section" style={{ padding: spacing.md }}>
            {base.title}
          </EditorialTitle>
        ) : (
          <TripBanner trip={base} />
        )}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            columnGap: spacing.xs,
            paddingHorizontal: spacing.sm,
          }}
        >
          <Action
            label="Edit trip"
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
          <Action
            label="Reminders"
            variant="quiet"
            trailingIcon="bell"
            disabled={saving}
            onPress={() =>
              continueWith(() =>
                router.push({
                  pathname: "/notifications",
                  params: { trip: base.id },
                }),
              )
            }
          />
          <FeatureHelp feature="Itineraries" />
        </View>
        <View
          accessibilityRole="tablist"
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: spacing.xs,
            padding: spacing.xs,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: colors.line,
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
        {reminderStop && (
          <View
            style={{
              gap: spacing.xs,
              padding: spacing.md,
              backgroundColor: colors.raised,
            }}
          >
            <Text style={{ ...typography.captionStrong, color: colors.accent }}>
              {addedStop ? "Destination added" : "Scheduled stop"}
            </Text>
            <EditorialTitle size="card">
              {reminderStop.place?.title ?? "Destination unavailable"}
            </EditorialTitle>
            <Text style={{ ...typography.caption, color: colors.muted }}>
              {visitTime(reminderStop)}
            </Text>
          </View>
        )}
        {mode !== "Schedule" && !!notes && (
          <View
            style={{
              borderTopWidth: StyleSheet.hairlineWidth,
              borderColor: colors.line,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Trip notes"
              accessibilityState={{ expanded: notesExpanded }}
              onPress={() => setNotesExpanded((expanded) => !expanded)}
              style={({ pressed }) => ({
                backgroundColor: pressed ? colors.raised : "transparent",
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
                minHeight: 48,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
              })}
            >
              <View style={{ flex: 1, gap: spacing.xs }}>
                <Text style={{ ...typography.label, color: colors.text }}>
                  Trip notes
                </Text>
                {!notesExpanded && (
                  <Text
                    numberOfLines={1}
                    style={{ ...typography.caption, color: colors.muted }}
                  >
                    {notes}
                  </Text>
                )}
              </View>
              <View
                style={{
                  transform: [{ rotate: notesExpanded ? "180deg" : "0deg" }],
                }}
              >
                <Icon name="down" color={colors.accent} size={18} />
              </View>
            </Pressable>
            {notesExpanded && (
              <Text
                selectable
                style={{
                  ...typography.body,
                  color: colors.text,
                  paddingHorizontal: spacing.md,
                  paddingBottom: spacing.md,
                }}
              >
                {notes}
              </Text>
            )}
          </View>
        )}
      </View>
      {!!notice && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ ...typography.body, color: colors.danger }}
        >
          {notice}
        </Text>
      )}
      {mode !== "Schedule" && (
        <View style={{ gap: spacing.sm }}>
          {canReorderDays ? (
            <SortableDays
              key={base.version}
              ids={days.map(({ id }) => id)}
              footer={addDay}
              renderDay={renderDay}
              onHold={setHeldDay}
              onReorder={reorderDays}
              disabled={saving || !!draft || !!editor}
            />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.sm }}
            >
              <View
                accessibilityRole="tablist"
                style={{ flexDirection: "row", gap: spacing.sm }}
              >
                {days.map(({ id }) => renderDay(id))}
                {addDay}
              </View>
            </ScrollView>
          )}
        </View>
      )}
      {mode === "Schedule" && (
        <View style={{ gap: spacing.xs }}>
          <EditorialTitle accessibilityRole="header" size="section">
            Schedule
          </EditorialTitle>
          <Text style={{ ...typography.caption, color: colors.muted }}>
            {days.length} {days.length === 1 ? "day" : "days"} · Palawan local
            time
          </Text>
        </View>
      )}
    </View>
  );
  function renderDayHeader(day: (typeof sections)[number]) {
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
              ...typography.bodyStrong,
              color: colors.text,
            }}
          >
            Day {day.day_number}
            {date ? ` · ${date}` : ""}
          </Text>
        </View>
        {mode !== "My route" && !day.data.length && (
          <Text style={{ ...typography.body, color: colors.muted }}>
            No stops planned.
          </Text>
        )}
        {mode === "Itinerary" && day.data.length > 1 && !draft && !editor && (
          <Text style={{ ...typography.caption, color: colors.muted }}>
            Hold and drag a stop to reorder
          </Text>
        )}
        {mode === "My route" && (
          <TripRoute
            stops={stops}
            onOptimize={
              saving || draft || editor
                ? undefined
                : (ids) =>
                    showDialog(
                      "Use a shorter route?",
                      "Flexible stops will follow a shorter path between their map pins. Scheduled visits stay in place.",
                      [
                        { text: "Keep current order", style: "cancel" },
                        {
                          text: "Apply order",
                          onPress: () =>
                            change({
                              action: "reorder",
                              payload: {
                                day_id: selectedDay.id,
                                item_ids: ids,
                              },
                            }),
                        },
                      ],
                    )
            }
          />
        )}
      </View>
    );
  }
  const hasTripArea = Boolean(base.area_id || base.areas?.id);
  function openDestinationPicker(mode: "explore" | "search") {
    continueWith((confirmed) =>
      router.push({
        pathname: "/trip-destinations",
        params: { id: confirmed.id, day: selectedDay.id, mode },
      }),
    );
  }
  const plannerFooter = (
    <View
      style={{
        gap: spacing.md,
        paddingTop: spacing.sm,
        paddingStart:
          mode === "Itinerary" && stops.length ? 24 + spacing.md : 0,
      }}
    >
      {!draft &&
        mode !== "Schedule" &&
        (hasTripArea ? (
          <AddDestinationPanel
            disabled={saving}
            search={() => openDestinationPicker("search")}
            onExplore={() => openDestinationPicker("explore")}
          />
        ) : (
          <Action
            label="Choose a trip area"
            trailingIcon="add"
            disabled={saving}
            onPress={() =>
              continueWith((confirmed) =>
                router.push({
                  pathname: "/trip-form",
                  params: { id: confirmed.id, mode: "set-area" },
                }),
              )
            }
          />
        ))}
      {saved && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ ...typography.label, color: colors.accent }}
        >
          Changes saved
        </Text>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      {mode === "Itinerary" ? (
        <SortableStopDay
          revision={`${selectedDay.id}:${base.version}`}
          bottomInset={draft ? 0 : insets.bottom}
          header={
            <>
              {plannerHeader}
              {renderDayHeader(sections[0])}
            </>
          }
          footer={plannerFooter}
          stops={stops}
          disabled={saving || !!draft || !!editor || stops.length < 2}
          onActions={openStopActions}
          onReorder={async (id, target) => {
            const order = stopOrder(id, target);
            return (
              !!order &&
              !draft &&
              !editor &&
              !saving &&
              !!(await run(base, order))
            );
          }}
          renderStop={(stop, index, grip) => (
            <StopCard
              stop={stop}
              number={index + 1}
              overlapping={overlaps.has(stop.id)}
              editor={editor}
              edit={setEditor}
              change={(changes) => editStop(stop, changes)}
              dragHandle={stops.length > 1 ? grip : undefined}
              menu={{
                disabled: saving,
                onPress: () => openStopActions(stop.id),
              }}
            />
          )}
        />
      ) : (
        <SectionList
          key={mode}
          sections={sections}
          keyExtractor={(stop) => stop.id}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{
            padding: spacing.page,
            paddingBottom: spacing.xl + (draft ? 0 : insets.bottom),
          }}
          ListHeaderComponent={plannerHeader}
          renderSectionHeader={({ section }) => renderDayHeader(section)}
          renderItem={({ item: stop, section }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Open this day to edit its stops"
              onPress={() => openDay(section.id)}
              style={({ pressed }) => ({
                minHeight: 56,
                paddingVertical: spacing.sm,
                paddingHorizontal: spacing.md,
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                gap: spacing.sm,
                backgroundColor: pressed ? colors.raised : colors.surface,
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: colors.line,
              })}
            >
              <Text
                style={{
                  ...typography.captionStrong,
                  color: colors.accent,
                  minWidth: 104,
                }}
              >
                {visitTime(stop).split(" · ")[0]}
              </Text>
              <View style={{ flex: 1, minWidth: 110 }}>
                <Text style={{ ...typography.bodyStrong, color: colors.text }}>
                  {stop.place?.title ?? "Destination unavailable"}
                </Text>
                {overlaps.has(stop.id) && (
                  <Text style={{ ...typography.caption, color: colors.gold }}>
                    Overlapping time
                  </Text>
                )}
              </View>
              <Icon name="chevron" size={16} color={colors.muted} />
            </Pressable>
          )}
          renderSectionFooter={() => <View style={{ height: spacing.md }} />}
          ListFooterComponent={plannerFooter}
        />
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
                        showDialog(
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

function OwnedTrip({
  owner,
  id,
  initialDay,
  initialStop,
  addedStop,
  paused,
}: {
  owner: string;
  id: string;
  initialDay?: string;
  initialStop?: string;
  addedStop?: boolean;
  paused: boolean;
}) {
  const query = useQuery({
    queryKey: tripKey(owner, id),
    enabled: !paused,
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
  if (query.data)
    return (
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1, display: paused ? "none" : "flex" }}>
          <Planner
            owner={owner}
            latest={query.data}
            initialDay={initialDay}
            initialStop={initialStop}
            addedStop={addedStop}
            paused={paused}
          />
        </View>
        {paused && (
          <StatusPanel
            title="Reconnecting to your itinerary"
            message="Your edits are still here."
          />
        )}
      </View>
    );
  if (query.isPending)
    return (
      <StatusPanel
        title={
          query.isPaused ? "Connect to load the itinerary" : "Loading itinerary"
        }
        loading={!query.isPaused}
        skeleton="planner"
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
  requestedDay,
  requestedStop,
  addedStop,
}: {
  id: string | string[] | undefined;
  requestedDay?: string | string[];
  requestedStop?: string | string[];
  addedStop?: boolean;
}) {
  const { identity, verifiedOwner, premium, reconnecting, checking, denied } =
    useAccount();
  const verified = premium ? verifiedOwner : undefined;
  const [lastOwner, setLastOwner] = useState(verified);
  if (verified && verified !== lastOwner) setLastOwner(verified);
  if (
    lastOwner &&
    (identity?.id !== lastOwner || denied || (verifiedOwner && !premium))
  )
    setLastOwner(undefined);
  const paused =
    !verifiedOwner &&
    !denied &&
    (reconnecting || checking) &&
    !!lastOwner &&
    lastOwner === identity?.id;
  const owner = verified ?? (paused ? lastOwner : undefined);
  const parsed = tripIdSchema.safeParse(id);
  if (!parsed.success) return <StatusPanel title="Itinerary unavailable" />;
  if (!owner || Platform.OS === "web") return <TripAccess />;
  return (
    <OwnedTrip
      key={`${owner}:${parsed.data}:${requestedDay ?? ""}:${requestedStop ?? ""}`}
      owner={owner}
      id={parsed.data}
      initialDay={tripIdSchema.safeParse(requestedDay).data}
      initialStop={tripIdSchema.safeParse(requestedStop).data}
      addedStop={addedStop}
      paused={paused}
    />
  );
}
