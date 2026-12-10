import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, usePreventRemove } from "expo-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { StatusPanel } from "@/components/status-panel";
import { CategoryCards, CategoryDock } from "@/features/map/discovery-controls";
import { categoriesForArea } from "@/lib/api/contracts";
import { useMapCatalog } from "@/features/places/queries";
import { assetIcon, transportIcon } from "@/features/places/travel-icons";
import {
  useCollection,
  useCollectionAction,
} from "@/features/saved/collection-queries";
import { ApiError } from "@/lib/api/client";
import { compareTravelTime } from "@/lib/api/places";
import { AddDestinationPanel } from "./add-destination-panel";
import {
  addTripStop,
  existingStopDay,
  getPlanningPlaces,
  getTrip,
  itineraryLibraryKey,
  tripIdSchema,
  tripKey,
  stopDraftSchema,
  type StopDraft,
  type Trip,
} from "@/lib/api/trips";
import { api, useAccount } from "@/lib/query/provider";
import { radius, spacing, useAppTheme } from "@/theme";
import { TripAccess } from "./access";
import { confirmStructure } from "./trip-feedback";
import { TripPhoto } from "./trip-photo";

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
  async function add(trip: Trip, day: string, place: string, draft: StopDraft) {
    if (active.current) return false;
    if (!stopDraftSchema.safeParse(draft).success) return false;
    const controller = new AbortController();
    active.current = controller;
    const key = tripKey(owner, trip.id);
    setBusy(true);
    setError("");
    try {
      const result = await addTripStop(
        api,
        owner,
        trip,
        day,
        place,
        draft,
        controller.signal,
      );
      await query.cancelQueries({ queryKey: key, exact: true });
      if (controller.signal.aborted) return false;
      query.setQueryData<Trip>(key, (cached) =>
        cached && cached.version > result.version ? cached : result,
      );
      void query.invalidateQueries({ queryKey: itineraryLibraryKey(owner) });
      confirmStructure();
      const stop = result.items.find(
        (item) =>
          item.day_id === day && (item.place_id ?? item.place?.id) === place,
      );
      return { stopId: stop?.id };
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
  explore: initialExplore,
}: {
  owner: string;
  trip: Trip;
  initialDay?: string;
  explore: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [gridHeight, setGridHeight] = useState(0);
  const [explore, setExplore] = useState(initialExplore);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [transport, setTransport] = useState("");
  const [asset, setAsset] = useState("");
  const selectedDay =
    trip.itinerary_days.find(({ id }) => id === initialDay) ??
    trip.itinerary_days[0];
  const bucket = useCollection("bucketlist");
  const bucketAction = useCollectionAction();
  const savedPlaces = new Set(bucket.data?.data.map((entry) => entry.place_id));
  const term = text.trim();
  useEffect(() => {
    const timer = setTimeout(() => setSearch(term), 250);
    return () => clearTimeout(timer);
  }, [term]);
  const map = useMapCatalog(explore);
  const area = trip.area_id ?? trip.areas?.id;
  const categories = categoriesForArea(map.data, trip.areas?.slug);
  const available = trip.areas?.slug
    ? map.data?.availability[trip.areas.slug]
    : undefined;
  const unavailable = new Set(
    categories
      .filter(({ slug }) => available && !available[slug])
      .map(({ slug }) => slug),
  );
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
  const results = current ? (catalog.data?.data ?? []) : [];
  const addedPlaceIds = new Set(
    trip.items.map((item) => item.place_id ?? item.place?.id),
  );
  const items = explore
    ? results.filter(({ id }) => !addedPlaceIds.has(id))
    : results;
  const options = (key: "accessibility" | "assets") =>
    [...new Set(items.flatMap((place) => place[key] ?? []))].sort((a, b) =>
      a.localeCompare(b),
    );
  const visible = items
    .filter((place) =>
      explore
        ? (!transport || place.accessibility?.includes(transport)) &&
          (!asset || place.assets?.includes(asset))
        : place.title.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
    )
    .sort((a, b) => compareTravelTime(a.travelMinutes, b.travelMinutes));
  const caption = { ...typography.caption, color: colors.muted };
  const heading = (
    <View style={{ gap: spacing.xs }}>
      <EditorialTitle accessibilityRole="header" size="title">
        Add destination
      </EditorialTitle>
      <Text style={caption}>
        {trip.areas?.name} · Day {selectedDay.day_number}
      </Text>
    </View>
  );

  function selectCategory(slug: string) {
    setCategory(slug);
    setTransport("");
    setAsset("");
  }

  if (!area)
    return (
      <StatusPanel
        title="Choose a trip area"
        message="Set a trip area from the itinerary to browse destinations nearby."
      />
    );
  if (explore && !category)
    return (
      <View style={{ flex: 1, paddingBottom: bottom }}>
        <View
          style={{
            width: Math.min(width, 600),
            alignSelf: "center",
            paddingHorizontal: spacing.page,
            paddingTop: spacing.page,
          }}
        >
          {heading}
          <Action
            label="Search destinations"
            variant="quiet"
            trailingIcon="search"
            compact
            onPress={() => setExplore(false)}
          />
        </View>
        <ScrollView
          style={{ flex: 1 }}
          onLayout={(event) => setGridHeight(event.nativeEvent.layout.height)}
        >
          {categories.length ? (
            <CategoryCards
              categories={categories}
              coverArea={trip.areas?.slug ?? ""}
              onSelect={selectCategory}
              unavailable={unavailable}
              viewportHeight={gridHeight}
              discovery
            />
          ) : (
            <View style={{ padding: spacing.page }}>
              <StatusPanel
                title={
                  map.isError
                    ? "Couldn’t load categories"
                    : map.isPaused
                      ? "Connect to load categories"
                      : map.isPending
                        ? "Loading categories"
                        : "No destination categories available"
                }
                loading={map.isPending && !map.isPaused}
                skeleton="categories"
                onRetry={map.isError ? () => void map.refetch() : undefined}
              />
            </View>
          )}
        </ScrollView>
      </View>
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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.xs }}
        >
          {choices.map((value) => (
            <Action
              key={value}
              label={value}
              trailingIcon={
                title === "Transport" ? transportIcon(value) : assetIcon(value)
              }
              variant={value === selected ? "primary" : "secondary"}
              compact
              onPress={() => onSelect(value === selected ? "" : value)}
            />
          ))}
        </ScrollView>
      </View>
    );
  }
  return (
    <FlatList
      data={visible}
      keyExtractor={(place) => place.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
      contentContainerStyle={{
        padding: spacing.page,
        gap: spacing.md,
        paddingBottom: bottom + spacing.xl,
      }}
      ListHeaderComponent={
        <View style={{ gap: spacing.md }}>
          {explore ? (
            heading
          ) : (
            <Text style={caption}>
              {trip.areas?.name} · Day {selectedDay.day_number}
            </Text>
          )}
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
              <Action
                label="Search destinations"
                variant="quiet"
                trailingIcon="search"
                compact
                onPress={() => setExplore(false)}
              />
              <View style={{ marginHorizontal: -spacing.page }}>
                <CategoryDock
                  filters
                  compact
                  categories={categories.filter(
                    ({ slug }) => !unavailable.has(slug),
                  )}
                  selected={category}
                  onSelect={selectCategory}
                />
              </View>
              {facets(
                "Transport",
                options("accessibility"),
                transport,
                setTransport,
              )}
              {facets("Destination assets", options("assets"), asset, setAsset)}
            </>
          ) : (
            <AddDestinationPanel
              search={{ value: text, onChange: setText }}
              onExplore={() => setExplore(true)}
            />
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
                  : explore && !items.length
                    ? "No more destinations in this category"
                    : "No matching destinations"
            }
            loading={catalog.isPending && !catalog.isPaused}
            skeleton="collection"
            onRetry={catalog.isError ? () => void catalog.refetch() : undefined}
          />
        ) : undefined
      }
      renderItem={({ item }) => {
        const added = existingStopDay(trip, item.id);
        const isSaved = savedPlaces.has(item.id);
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
              onPress={() =>
                router.push({
                  pathname: "/place/[id]",
                  params: {
                    id: item.id,
                    trip: trip.id,
                    day: selectedDay.id,
                    source: explore ? "explore" : undefined,
                  },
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
            {added && (
              <Text style={caption}>Already on Day {added.day_number}</Text>
            )}
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  isSaved
                    ? `Remove ${item.title} from Bucketlist`
                    : `Add ${item.title} to Bucketlist`
                }
                accessibilityState={{
                  selected: isSaved,
                  busy: bucketAction.busy === item.id,
                  disabled: !bucket.data || Boolean(bucketAction.busy),
                }}
                disabled={!bucket.data || Boolean(bucketAction.busy)}
                onPress={(event) =>
                  void bucketAction.change(
                    item.id,
                    [isSaved ? "unsave" : "save"],
                    explore ? undefined : event.nativeEvent,
                  )
                }
                style={({ pressed }) => ({
                  minWidth: 48,
                  minHeight: 48,
                  borderWidth: 1,
                  borderColor: isSaved ? colors.accent : colors.line,
                  backgroundColor: isSaved ? colors.raised : undefined,
                  borderRadius: radius.control,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed || !bucket.data ? 0.55 : 1,
                })}
              >
                <Icon name="bucket" color={colors.accent} size={18} />
              </Pressable>
              <Action
                label={added ? "Already added" : "Add destination"}
                style={{ flex: 1 }}
                disabled={!!added}
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: "/trip-add-place",
                    params: {
                      id: item.id,
                      trip: trip.id,
                      day: selectedDay.id,
                      source: explore ? "explore" : undefined,
                    },
                  })
                }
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
