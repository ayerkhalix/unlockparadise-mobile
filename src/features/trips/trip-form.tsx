import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, usePreventRemove } from "expo-router";
import { useLayoutEffect, useRef, useState, type ComponentRef } from "react";
import {
  Keyboard,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useInputReveal } from "@/lib/use-input-reveal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { useAppDialog } from "@/components/app-dialog";
import { EditorialTitle } from "@/components/editorial-title";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import {
  changeTrip,
  createTrip,
  deleteTrip,
  getTrip,
  getTripAreas,
  itineraryLibraryKey,
  tripDuration,
  tripIdSchema,
  tripKey,
  tripNotesLimit,
  tripSettings,
  type Trip,
} from "@/lib/api/trips";
import { api, useAccount } from "@/lib/query/provider";
import { radius, spacing, useAppTheme } from "@/theme";
import { TripAccess } from "./access";
import { tripDates, tripDayDate } from "./model";
import { TripDatePicker } from "./trip-date-picker";

function Form({
  owner,
  initial,
  setAreaOnly = false,
}: {
  owner: string;
  initial?: Trip;
  setAreaOnly?: boolean;
}) {
  const showDialog = useAppDialog();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const keyboard = useInputReveal(scroll);
  const client = useQueryClient();
  const { colors, typography } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  const [baseline, setBaseline] = useState(initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const assigningArea =
    !!baseline && setAreaOnly && !(baseline.area_id || baseline.areas?.id);
  const canChooseArea = !baseline || assigningArea;
  const [area, setArea] = useState<string>();
  const [choosingArea, setChoosingArea] = useState(assigningArea);
  const [dated, setDated] = useState(!initial || Boolean(initial.start_date));
  const [start, setStart] = useState(initial?.start_date ?? null);
  const [end, setEnd] = useState(initial?.end_date ?? null);
  const [days, setDays] = useState(String(initial?.itinerary_days.length ?? 1));
  const [field, setField] = useState<"start" | "end">();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const active = useRef<AbortController | null>(null);
  useLayoutEffect(() => () => active.current?.abort(), []);
  usePreventRemove(saving, ({ repeat }) => {
    if (!active.current) repeat();
  });
  const options = useQuery({
    queryKey: ["trip-areas"],
    enabled: canChooseArea,
    queryFn: ({ signal }) => getTripAreas(api, signal),
    staleTime: 60000,
  });
  const dayCount = dated ? tripDuration(start, end) : Number(days);
  const settings = tripSettings.safeParse({
    title,
    area_id: canChooseArea ? area : undefined,
    notes,
    start_date: dated ? start : null,
    end_date: dated ? end : null,
    day_count: dayCount,
  });
  const populatedLastDay =
    baseline?.itinerary_days
      .filter((day) => baseline.items.some((stop) => stop.day_id === day.id))
      .at(-1)?.day_number ?? 0;
  const incompatibleArea =
    assigningArea &&
    !!area &&
    !!baseline?.items.some(
      (stop) =>
        stop.place?.areaIds?.length && !stop.place.areaIds.includes(area!),
    );
  const canSave =
    settings.success &&
    (!canChooseArea || !!area) &&
    !incompatibleArea &&
    (dayCount ?? 0) >= populatedLastDay &&
    !conflict;
  const areaLabel =
    options.data?.data.find((entry) => entry.id === area)?.name ??
    baseline?.areas?.name ??
    "Choose area";
  const inputStyle = {
    ...typography.body,
    color: colors.text,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.control,
    minHeight: 48,
    borderColor: colors.line,
    borderWidth: 1,
  };
  const labelStyle = { ...typography.label, color: colors.text };

  async function submit(operation: "save" | "delete" | "reload") {
    if (active.current || (operation === "save" && !canSave)) return;
    const controller = new AbortController();
    active.current = controller;
    setSaving(true);
    setError("");
    Keyboard.dismiss();
    try {
      if (operation === "reload" && baseline) {
        const fresh = await getTrip(api, owner, baseline.id, controller.signal);
        if (controller.signal.aborted) return;
        client.setQueryData(tripKey(owner, fresh.id), fresh);
        setBaseline(fresh);
        setTitle(fresh.title);
        setNotes(fresh.notes ?? "");
        setArea(undefined);
        setStart(fresh.start_date);
        setEnd(fresh.end_date);
        setDated(Boolean(fresh.start_date));
        setDays(String(fresh.itinerary_days.length));
        setConflict(false);
      } else if (operation === "delete" && baseline) {
        await deleteTrip(api, owner, baseline, controller.signal);
        if (controller.signal.aborted) return;
        active.current = null;
        router.dismissTo("/trips");
        void client.invalidateQueries({ queryKey: itineraryLibraryKey(owner) });
        void client.invalidateQueries({
          queryKey: tripKey(owner, baseline.id),
        });
      } else if (operation === "save" && settings.success) {
        const result = baseline
          ? await changeTrip(
              api,
              owner,
              baseline,
              { action: "update", payload: settings.data },
              controller.signal,
            )
          : await createTrip(api, owner, settings.data, controller.signal);
        const key = tripKey(owner, result.id);
        await client.cancelQueries({ queryKey: key, exact: true });
        if (controller.signal.aborted) return;
        client.setQueryData<Trip>(key, (cached) =>
          cached && cached.version > result.version ? cached : result,
        );
        void client.invalidateQueries({ queryKey: itineraryLibraryKey(owner) });
        active.current = null;
        if (baseline) router.back();
        else
          router.replace({ pathname: "/trip/[id]", params: { id: result.id } });
      }
    } catch (failure) {
      if (controller.signal.aborted) return;
      if (failure instanceof ApiError && failure.status === 409)
        setConflict(true);
      setError(
        failure instanceof ApiError && failure.status === 422 && assigningArea
          ? "Choose an area that includes all existing stops."
          : failure instanceof ApiError
            ? failure.message
            : operation === "save" && !baseline
              ? "Couldn’t confirm creation. Check My itineraries before trying again."
              : "Couldn’t confirm this change. Try again.",
      );
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  return (
    <ScrollView
      ref={scroll}
      {...keyboard.scrollProps}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: spacing.page,
        gap: spacing.lg,
        paddingBottom: bottom + spacing.xl + keyboard.keyboardOverlap,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="display">
        {assigningArea
          ? "Set trip area"
          : baseline
            ? "Edit trip"
            : "New itinerary"}
      </EditorialTitle>
      {!assigningArea && (
        <>
          <View style={{ gap: spacing.sm }}>
            <Text style={labelStyle}>Itinerary name</Text>
            <TextInput
              accessibilityLabel="Itinerary name"
              placeholder="Palawan escape"
              placeholderTextColor={colors.muted}
              value={title}
              onChangeText={setTitle}
              editable={!saving}
              maxLength={120}
              style={inputStyle}
            />
          </View>
          <View style={{ gap: spacing.sm }}>
            <Text style={labelStyle}>Trip notes (optional)</Text>
            <TextInput
              accessibilityLabel="Trip notes (optional)"
              placeholder="Add a description, reminders, or plans for the group."
              placeholderTextColor={colors.muted}
              value={notes}
              onChangeText={setNotes}
              editable={!saving}
              maxLength={tripNotesLimit}
              multiline
              textAlignVertical="top"
              style={[inputStyle, { minHeight: 96, maxHeight: 176 }]}
            />
          </View>
        </>
      )}
      {canChooseArea && (
        <View style={{ gap: spacing.sm }}>
          <Text style={labelStyle}>Area</Text>
          <Action
            label={areaLabel}
            trailingIcon="down"
            variant="secondary"
            disabled={saving}
            onPress={() => setChoosingArea((value) => !value)}
          />
          {incompatibleArea && (
            <Text style={{ ...typography.caption, color: colors.danger }}>
              Choose an area that includes all existing stops.
            </Text>
          )}
          {choosingArea &&
            (options.data ? (
              options.data.data.map((entry) => (
                <Action
                  key={entry.id}
                  label={entry.name}
                  variant="quiet"
                  trailingIcon={area === entry.id ? "check" : undefined}
                  onPress={() => {
                    setArea(entry.id);
                    setChoosingArea(false);
                  }}
                />
              ))
            ) : (
              <StatusPanel
                title={
                  options.isError ? "Couldn’t load areas" : "Loading areas"
                }
                loading={options.isPending && !options.isPaused}
                onRetry={
                  options.isError ? () => void options.refetch() : undefined
                }
              />
            ))}
        </View>
      )}
      {!assigningArea && (
        <View style={{ gap: spacing.sm }}>
          <Text style={labelStyle}>Travel dates</Text>
          <View
            style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}
          >
            <Action
              label="Set dates"
              variant={dated ? "primary" : "secondary"}
              selected={dated}
              onPress={() => {
                Keyboard.dismiss();
                setDated(true);
                setField(start ? undefined : "start");
              }}
            />
            <Action
              label="Flexible"
              variant={dated ? "secondary" : "primary"}
              selected={!dated}
              onPress={() => {
                Keyboard.dismiss();
                setDated(false);
                setField(undefined);
              }}
            />
          </View>
          {dated ? (
            <>
              <View
                style={{
                  flexDirection: "row",
                  gap: spacing.sm,
                }}
              >
                <Action
                  compact
                  style={{ flex: 1, minWidth: 0 }}
                  label={
                    start
                      ? `Start date, ${tripDates(start, start)}`
                      : "Start date"
                  }
                  displayLabel={
                    start ? `Start · ${tripDayDate(start, 1)}` : "Start date"
                  }
                  variant="secondary"
                  trailingIcon="trips"
                  onPress={() => {
                    Keyboard.dismiss();
                    setField("start");
                  }}
                />
                <Action
                  compact
                  style={{ flex: 1, minWidth: 0 }}
                  label={end ? `End date, ${tripDates(end, end)}` : "End date"}
                  displayLabel={
                    end ? `End · ${tripDayDate(end, 1)}` : "End date"
                  }
                  variant="secondary"
                  trailingIcon="trips"
                  onPress={() => {
                    Keyboard.dismiss();
                    setField("end");
                  }}
                />
              </View>
              {field && (
                <TripDatePicker
                  key={field}
                  title={field === "start" ? "Start date" : "End date"}
                  value={field === "start" ? (start ?? end) : (end ?? start)}
                  onConfirm={(next) => {
                    if (field === "start") {
                      setStart(next);
                      if (!end || end < next) setEnd(next);
                    } else {
                      setEnd(next);
                      if (!start) setStart(next);
                    }
                    setField(undefined);
                  }}
                  onClose={() => setField(undefined)}
                />
              )}
              <Text style={{ ...typography.caption, color: colors.muted }}>
                {dayCount
                  ? `${dayCount} ${dayCount === 1 ? "day" : "days"}`
                  : "Choose a date range from 1 to 60 days."}
              </Text>
            </>
          ) : (
            <>
              <Text style={labelStyle}>Number of days</Text>
              <TextInput
                accessibilityLabel="Number of days"
                value={days}
                onChangeText={(value) => setDays(value.replace(/\D/g, ""))}
                editable={!saving}
                keyboardType="number-pad"
                maxLength={2}
                style={inputStyle}
              />
              <Text style={{ ...typography.caption, color: colors.muted }}>
                1 to 60 days
              </Text>
            </>
          )}
        </View>
      )}
      {(dayCount ?? 0) < populatedLastDay && (
        <Text style={{ ...typography.body, color: colors.danger }}>
          Move or remove the stops from the last days before shortening the
          trip.
        </Text>
      )}
      {!!error && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ ...typography.body, color: colors.danger }}
        >
          {error}
        </Text>
      )}
      {conflict ? (
        <Action
          label="Reload trip details"
          busy={saving}
          onPress={() => void submit("reload")}
        />
      ) : (
        <Action
          label={
            assigningArea
              ? "Set area"
              : baseline
                ? "Save trip details"
                : "Create itinerary"
          }
          disabled={!canSave}
          busy={saving}
          onPress={() => void submit("save")}
        />
      )}
      <Action
        label="Cancel"
        variant="quiet"
        disabled={saving}
        onPress={() => router.back()}
      />
      {baseline && !assigningArea && (
        <Action
          label="Delete itinerary"
          variant="secondary"
          disabled={saving || conflict}
          trailingIcon="trash"
          onPress={() =>
            showDialog(
              "Delete itinerary?",
              `“${baseline.title}” and all its stops will be permanently deleted.`,
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Delete itinerary",
                  style: "destructive",
                  onPress: () => void submit("delete"),
                },
              ],
            )
          }
        />
      )}
    </ScrollView>
  );
}

function EditForm({
  owner,
  id,
  setAreaOnly,
}: {
  owner: string;
  id: string;
  setAreaOnly: boolean;
}) {
  const trip = useQuery({
    queryKey: tripKey(owner, id),
    queryFn: ({ signal }) => getTrip(api, owner, id, signal),
  });
  if (
    trip.error instanceof ApiError &&
    [401, 403, 404].includes(trip.error.status)
  )
    return <StatusPanel title="Itinerary unavailable" />;
  if (trip.data)
    return <Form owner={owner} initial={trip.data} setAreaOnly={setAreaOnly} />;
  return (
    <StatusPanel
      title={trip.isError ? "Couldn’t load itinerary" : "Loading itinerary"}
      loading={trip.isPending && !trip.isPaused}
      onRetry={trip.isError ? () => void trip.refetch() : undefined}
    />
  );
}

export function TripFormScreen({
  id,
  setAreaOnly = false,
}: {
  id?: string | string[];
  setAreaOnly?: boolean;
}) {
  const { verifiedOwner: owner, premium } = useAccount();
  if (!owner || !premium || Platform.OS === "web") return <TripAccess />;
  if (!id) return <Form key={owner} owner={owner} />;
  const parsed = tripIdSchema.safeParse(id);
  return parsed.success ? (
    <EditForm
      key={owner + parsed.data}
      owner={owner}
      id={parsed.data}
      setAreaOnly={setAreaOnly}
    />
  ) : (
    <StatusPanel title="Itinerary unavailable" />
  );
}
