import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, usePreventRemove } from "expo-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { StatusPanel } from "@/components/status-panel";
import { CategoryDock } from "@/features/map/discovery-controls";
import {
  useCollection,
  useCollectionAction,
} from "@/features/saved/collection-queries";
import { ApiError } from "@/lib/api/client";
import { mapMetadataSchema } from "@/lib/api/contracts";
import {
  changeTrip,
  getPlanningPlaces,
  getTrip,
  itineraryLibraryKey,
  tripIdSchema,
  tripKey,
  type PlanningPlace,
  type Trip,
} from "@/lib/api/trips";
import { api, useAccount } from "@/lib/query/provider";
import { radius, spacing, typography, useAppTheme } from "@/theme";
import { TripAccess } from "./access";
import { confirmStructure } from "./trip-feedback";
import { TripPhoto } from "./trip-photo";

export function includesStop(trip: Trip, day: string, place: string) {
  return trip.items.some(
    (item) =>
      item.day_id === day && (item.place_id ?? item.place?.id) === place,
  );
}

export function TripDayChoices({
  trip,
  selected,
  onSelect,
  disabled,
}: {
  trip: Trip;
  selected: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>
      {trip.itinerary_days.map((day) => (
        <Action
          key={day.id}
          label={`Day ${day.day_number}`}
          variant={day.id === selected ? "primary" : "secondary"}
          disabled={disabled}
          onPress={() => onSelect(day.id)}
        />
      ))}
    </View>
  );
}

export function useAddTripStop(owner: string) {
  const query = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  useLayoutEffect(() => () => active.current?.abort(), []);
  usePreventRemove(busy, ({ repeat }) => {
    if (!active.current) repeat();
  });
  async function add(trip: Trip, day: string, place: string) {
    if (active.current) return false;
    if (includesStop(trip, day, place)) {
      setError("This destination is already on that day.");
      return false;
    }
    const controller = new AbortController();
    active.current = controller;
    const key = tripKey(owner, trip.id);
    setBusy(true);
    setError("");
    try {
      const result = await changeTrip(
        api,
        owner,
        trip,
        { action: "add", payload: { day_id: day, place_id: place } },
        controller.signal,
      );
      await query.cancelQueries({ queryKey: key, exact: true });
      if (controller.signal.aborted) return false;
      query.setQueryData<Trip>(key, (cached) =>
        cached && cached.version > result.version ? cached : result,
      );
      void query.invalidateQueries({ queryKey: itineraryLibraryKey(owner) });
      confirmStructure();
      return true;
    } catch (failure) {
      if (controller.signal.aborted) return false;
      setError(
        failure instanceof ApiError
          ? failure.message
          : "Couldn’t confirm the stop. Try again.",
      );
      if (!(failure instanceof ApiError) || failure.status === 409)
        void query.invalidateQueries({ queryKey: key, exact: true });
      return false;
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return { add, busy, error };
}

function Catalog({
  owner,
  trip,
  initialDay,
  explore,
}: {
  owner: string;
  trip: Trip;
  initialDay?: string;
  explore: boolean;
}) {
  const { colors } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [transport, setTransport] = useState("");
  const [asset, setAsset] = useState("");
  const [choosing, setChoosing] = useState<PlanningPlace>();
  const [day, setDay] = useState(initialDay ?? trip.itinerary_days[0].id);
  const selectedDay =
    trip.itinerary_days.find(({ id }) => id === day) ?? trip.itinerary_days[0];
  const action = useAddTripStop(owner);
  const bucket = useCollection("bucketlist");
  const bucketAction = useCollectionAction();
  const savedPlaces = new Set(bucket.data?.data.map((entry) => entry.place_id));
  const term = text.trim();
  useEffect(() => {
    const timer = setTimeout(() => setSearch(term), 250);
    return () => clearTimeout(timer);
  }, [term]);
  const map = useQuery({
    queryKey: ["trip-explore-categories"],
    queryFn: ({ signal }) =>
      api.get("/api/v1/maps/", mapMetadataSchema, { signal }),
    enabled: explore,
    staleTime: 60000,
  });
  const area = trip.area_id ?? trip.areas?.id;
  const categoryOptions = map.data?.categories.filter((entry) => {
    const available =
      trip.areas?.slug && map.data?.availability[trip.areas.slug];
    return !available || (available[entry.slug] ?? 0) > 0;
  });
  const current = explore ? Boolean(category) : !!term && search === term;
  const catalog = useQuery({
    queryKey: [
      "account",
      owner,
      "trips",
      "catalog",
      trip.id,
      area,
      explore ? "category" : "search",
      explore ? category : search,
    ],
    queryFn: ({ signal }) =>
      getPlanningPlaces(
        api,
        owner,
        trip.id,
        explore ? { category } : { search },
        signal,
      ),
    enabled: current && Boolean(area),
  });
  const items = current ? (catalog.data?.data ?? []) : [];
  const options = (key: "accessibility" | "assets") =>
    [...new Set(items.flatMap((place) => place[key] ?? []))].sort((a, b) =>
      a.localeCompare(b),
    );
  const visible = items.filter((place) =>
    explore
      ? (!transport || place.accessibility?.includes(transport)) &&
        (!asset || place.assets?.includes(asset))
      : place.title.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  );
  const caption = { ...typography.caption, color: colors.muted };

  if (!area)
    return (
      <StatusPanel
        title="Choose a trip area"
        message="Set the area in Edit trip to find destinations for this itinerary."
      />
    );
  function facets(
    title: string,
    choices: string[],
    selected: string,
    onSelect: (value: string) => void,
  ) {
    if (!choices.length) return null;
    return (
      <View style={{ gap: spacing.xs }}>
        <Text style={caption}>{title}</Text>
        <View
          style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}
        >
          {choices.map((value) => (
            <Action
              key={value}
              label={value}
              variant={value === selected ? "primary" : "secondary"}
              onPress={() => onSelect(value === selected ? "" : value)}
            />
          ))}
        </View>
      </View>
    );
  }
  return (
    <FlatList
      data={visible}
      keyExtractor={(place) => place.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{
        padding: spacing.page,
        gap: spacing.md,
        paddingBottom: bottom + spacing.xl,
      }}
      ListHeaderComponent={
        <View style={{ gap: spacing.md }}>
          <EditorialTitle accessibilityRole="header" size="title">
            {explore ? "Explore options" : "Search destination"}
          </EditorialTitle>
          <Text style={caption}>
            {trip.areas?.name} · Day {selectedDay.day_number}
          </Text>
          {!!bucketAction.error && (
            <Text
              accessibilityLiveRegion="polite"
              style={{ ...caption, color: colors.danger }}
            >
              {bucketAction.error}
            </Text>
          )}
          {bucket.isError && (
            <Action
              label="Retry Bucketlist"
              variant="quiet"
              onPress={() => void bucket.refetch()}
            />
          )}
          {explore ? (
            <>
              {map.data ? (
                categoryOptions?.length ? (
                  <CategoryDock
                    categories={categoryOptions}
                    selected={category}
                    onSelect={(slug) => {
                      setCategory(slug);
                      setTransport("");
                      setAsset("");
                      setChoosing(undefined);
                    }}
                  />
                ) : (
                  <Text style={caption}>
                    No destination categories are available for this area.
                  </Text>
                )
              ) : (
                <StatusPanel
                  title={
                    map.isError
                      ? "Couldn’t load categories"
                      : "Loading categories"
                  }
                  loading={map.isPending && !map.isPaused}
                  onRetry={map.isError ? () => void map.refetch() : undefined}
                />
              )}
              {facets(
                "Transport",
                options("accessibility"),
                transport,
                setTransport,
              )}
              {facets("Destination assets", options("assets"), asset, setAsset)}
            </>
          ) : (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
                paddingLeft: spacing.md,
                borderRadius: radius.control,
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.surface,
              }}
            >
              <Icon name="search" size={19} color={colors.muted} />
              <TextInput
                accessibilityLabel="Destination name"
                value={text}
                onChangeText={(value) => {
                  setText(value);
                  setChoosing(undefined);
                }}
                placeholder="Search by destination name"
                maxLength={200}
                placeholderTextColor={colors.muted}
                returnKeyType="search"
                style={{
                  ...typography.body,
                  color: colors.text,
                  flex: 1,
                  minHeight: 48,
                }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                disabled={!text}
                onPress={() => {
                  setText("");
                  setChoosing(undefined);
                }}
                style={{
                  width: 48,
                  height: 48,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {!!text && <Icon name="close" size={16} color={colors.muted} />}
              </Pressable>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        current ? (
          <StatusPanel
            title={
              catalog.isError
                ? "Couldn’t load destinations"
                : catalog.isPending
                  ? catalog.isPaused
                    ? "Connect to load destinations"
                    : "Loading destinations"
                  : "No matching destinations"
            }
            loading={catalog.isPending && !catalog.isPaused}
            onRetry={catalog.isError ? () => void catalog.refetch() : undefined}
          />
        ) : undefined
      }
      renderItem={({ item }) => {
        const added = includesStop(trip, selectedDay.id, item.id);
        const expanded = choosing?.id === item.id;
        return (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: radius.card,
              padding: spacing.md,
              gap: spacing.sm,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`View ${item.title}`}
              disabled={action.busy}
              onPress={() =>
                router.push({
                  pathname: "/place/[id]",
                  params: { id: item.id, planner: "1" },
                })
              }
              style={{
                flexDirection: "row",
                gap: spacing.md,
                minHeight: 56,
                alignItems: "center",
              }}
            >
              {!!item.image && (
                <View
                  style={{
                    width: 54,
                    borderRadius: radius.control,
                    overflow: "hidden",
                  }}
                >
                  <TripPhoto source={item.image} size={54} label={item.title} />
                </View>
              )}
              <View style={{ flex: 1, gap: spacing.xs }}>
                <EditorialTitle size="card">{item.title}</EditorialTitle>
                <Text style={caption}>
                  {[item.category, item.area].filter(Boolean).join(" · ")}
                </Text>
              </View>
              <Icon name="chevron" size={16} color={colors.muted} />
            </Pressable>
            {expanded && (
              <TripDayChoices
                trip={trip}
                selected={selectedDay.id}
                onSelect={setDay}
                disabled={action.busy}
              />
            )}
            {expanded && !!action.error && (
              <Text
                accessibilityLiveRegion="polite"
                style={{ ...caption, color: colors.danger }}
              >
                {action.error}
              </Text>
            )}
            {added && (
              <Text style={caption}>
                Already on Day {selectedDay.day_number}
              </Text>
            )}
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  savedPlaces.has(item.id)
                    ? `Remove ${item.title} from Bucketlist`
                    : `Add ${item.title} to Bucketlist`
                }
                accessibilityState={{
                  selected: savedPlaces.has(item.id),
                  busy: bucketAction.busy === item.id,
                  disabled: !bucket.data || Boolean(bucketAction.busy),
                }}
                disabled={!bucket.data || Boolean(bucketAction.busy)}
                onPress={() =>
                  void bucketAction.change(item.id, [
                    savedPlaces.has(item.id) ? "unsave" : "save",
                  ])
                }
                style={({ pressed }) => ({
                  minWidth: 48,
                  minHeight: 48,
                  borderWidth: 1,
                  borderColor: colors.line,
                  borderRadius: radius.control,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed || !bucket.data ? 0.55 : 1,
                })}
              >
                <Icon
                  name={savedPlaces.has(item.id) ? "savedFilled" : "saved"}
                  color={colors.accent}
                  size={18}
                />
              </Pressable>
              <Action
                label={
                  expanded
                    ? `Add to Day ${selectedDay.day_number}`
                    : "Add to itinerary"
                }
                style={{ flex: 1 }}
                disabled={
                  (action.busy && !expanded) ||
                  (expanded && added) ||
                  (!expanded && added && trip.itinerary_days.length === 1)
                }
                busy={expanded && action.busy}
                variant="secondary"
                onPress={async () => {
                  if (!expanded) {
                    setChoosing(item);
                    return;
                  }
                  if (await action.add(trip, selectedDay.id, item.id))
                    router.back();
                }}
              />
            </View>
          </View>
        );
      }}
    />
  );
}
function OwnedCatalog({
  owner,
  id,
  day,
  explore,
}: {
  owner: string;
  id: string;
  day?: string;
  explore: boolean;
}) {
  const query = useQuery({
    queryKey: tripKey(owner, id),
    queryFn: ({ signal }) => getTrip(api, owner, id, signal),
  });
  if (
    query.error instanceof ApiError &&
    [401, 403, 404].includes(query.error.status)
  )
    return <StatusPanel title="Itinerary unavailable" />;
  return query.data ? (
    <Catalog
      owner={owner}
      trip={query.data}
      initialDay={day}
      explore={explore}
    />
  ) : (
    <StatusPanel
      title={query.isError ? "Couldn’t load itinerary" : "Loading itinerary"}
      loading={query.isPending && !query.isPaused}
      onRetry={query.isError ? () => void query.refetch() : undefined}
    />
  );
}

export function TripDestinationsScreen({
  id,
  day,
  mode,
}: {
  id?: string | string[];
  day?: string | string[];
  mode?: string | string[];
}) {
  const { verifiedOwner: owner, premium } = useAccount();
  const trip = tripIdSchema.safeParse(id);
  if (!owner || !premium || Platform.OS === "web") return <TripAccess />;
  if (!trip.success) return <StatusPanel title="Itinerary unavailable" />;
  return (
    <OwnedCatalog
      key={owner + trip.data}
      owner={owner}
      id={trip.data}
      day={typeof day === "string" ? day : undefined}
      explore={mode === "explore"}
    />
  );
}
