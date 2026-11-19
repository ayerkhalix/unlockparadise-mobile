import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, usePreventRemove } from "expo-router";
import { useLayoutEffect, useRef, useState } from "react";
import {
  Alert,
  Keyboard,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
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
  tripSettings,
  type Trip,
} from "@/lib/api/trips";
import { api, useAccount } from "@/lib/query/provider";
import { radius, spacing, useAppTheme } from "@/theme";
import { TripAccess } from "./access";
import { tripDates } from "./model";

function localDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function dateValue(value: Date) {
  return [value.getFullYear(), value.getMonth() + 1, value.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, "0"))
    .join("-");
}

function Form({ owner, initial }: { owner: string; initial?: Trip }) {
  const client = useQueryClient();
  const { colors, scheme, typography } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  const [baseline, setBaseline] = useState(initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [area, setArea] = useState(
    initial?.area_id ?? initial?.areas?.id ?? undefined,
  );
  const [choosingArea, setChoosingArea] = useState(false);
  const [dated, setDated] = useState(Boolean(initial?.start_date));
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
    queryFn: ({ signal }) => getTripAreas(api, signal),
    staleTime: 60000,
  });
  const dayCount = dated ? tripDuration(start, end) : Number(days);
  const settings = tripSettings.safeParse({
    title,
    area_id: area,
    notes: baseline?.notes ?? "",
    start_date: dated ? start : null,
    end_date: dated ? end : null,
    day_count: dayCount,
  });
  const populatedLastDay =
    baseline?.itinerary_days
      .filter((day) => baseline.items.some((stop) => stop.day_id === day.id))
      .at(-1)?.day_number ?? 0;
  const incompatibleArea =
    Boolean(area && area !== baseline?.area_id) &&
    !!baseline?.items.some(
      (stop) =>
        stop.place?.areaIds?.length && !stop.place.areaIds.includes(area!),
    );
  const canSave =
    settings.success &&
    Boolean(area || baseline) &&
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
        setArea(fresh.area_id ?? fresh.areas?.id ?? undefined);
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
        failure instanceof ApiError &&
          failure.status === 422 &&
          baseline &&
          area !== baseline.area_id
          ? "All stops must belong to the new area."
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
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: spacing.page,
        gap: spacing.lg,
        paddingBottom: bottom + spacing.xl,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="display">
        {baseline ? "Edit trip" : "New itinerary"}
      </EditorialTitle>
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
            Remove stops outside this area before changing it.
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
              title={options.isError ? "Couldn’t load areas" : "Loading areas"}
              loading={options.isPending && !options.isPaused}
              onRetry={
                options.isError ? () => void options.refetch() : undefined
              }
            />
          ))}
      </View>
      <View style={{ gap: spacing.sm }}>
        <Text style={labelStyle}>Travel dates</Text>
        <View
          style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}
        >
          <Action
            label="Flexible"
            variant={dated ? "secondary" : "primary"}
            onPress={() => {
              setDated(false);
              setField(undefined);
            }}
          />
          <Action
            label="Set dates"
            variant={dated ? "primary" : "secondary"}
            onPress={() => setDated(true)}
          />
        </View>
        {dated ? (
          <>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: spacing.sm,
              }}
            >
              <Action
                label={
                  start ? `Start · ${tripDates(start, start)}` : "Start date"
                }
                variant="secondary"
                onPress={() => setField("start")}
              />
              <Action
                label={end ? `End · ${tripDates(end, end)}` : "End date"}
                variant="secondary"
                onPress={() => setField("end")}
              />
            </View>
            {field && (
              <DateTimePicker
                key={field}
                value={localDate(
                  (field === "start" ? start : (end ?? start)) ??
                    dateValue(new Date()),
                )}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                presentation="dialog"
                themeVariant={scheme}
                onValueChange={(_, value) => {
                  const next = dateValue(value);
                  if (field === "start") {
                    setStart(next);
                    if (!end || end < next) setEnd(next);
                  } else {
                    setEnd(next);
                    if (!start) setStart(next);
                  }
                  if (Platform.OS !== "ios") setField(undefined);
                }}
                onDismiss={() => setField(undefined)}
              />
            )}
            {field && Platform.OS === "ios" && (
              <Action
                label="Done"
                variant="quiet"
                onPress={() => {
                  const today = dateValue(new Date());
                  if (field === "start" && !start) setStart(end ?? today);
                  if (field === "end" && !end) setEnd(start ?? today);
                  if (!start && !end) {
                    setStart(today);
                    setEnd(today);
                  }
                  setField(undefined);
                }}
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
          label={baseline ? "Save trip details" : "Create itinerary"}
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
      {baseline && (
        <Action
          label="Delete itinerary"
          variant="secondary"
          disabled={saving || conflict}
          trailingIcon="trash"
          onPress={() =>
            Alert.alert(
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

function EditForm({ owner, id }: { owner: string; id: string }) {
  const trip = useQuery({
    queryKey: tripKey(owner, id),
    queryFn: ({ signal }) => getTrip(api, owner, id, signal),
  });
  if (
    trip.error instanceof ApiError &&
    [401, 403, 404].includes(trip.error.status)
  )
    return <StatusPanel title="Itinerary unavailable" />;
  if (trip.data) return <Form owner={owner} initial={trip.data} />;
  return (
    <StatusPanel
      title={trip.isError ? "Couldn’t load itinerary" : "Loading itinerary"}
      loading={trip.isPending && !trip.isPaused}
      onRetry={trip.isError ? () => void trip.refetch() : undefined}
    />
  );
}

export function TripFormScreen({ id }: { id?: string | string[] }) {
  const { verifiedOwner: owner, premium } = useAccount();
  if (!owner || !premium || Platform.OS === "web") return <TripAccess />;
  if (!id) return <Form key={owner} owner={owner} />;
  const parsed = tripIdSchema.safeParse(id);
  return parsed.success ? (
    <EditForm key={owner + parsed.data} owner={owner} id={parsed.data} />
  ) : (
    <StatusPanel title="Itinerary unavailable" />
  );
}
