import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import { accountPlaceDetailSchema } from "@/lib/api/places";
import {
  getTrip,
  getTripLibrary,
  itineraryLibraryKey,
  tripIdSchema,
  tripKey,
} from "@/lib/api/trips";
import { api, useAccount } from "@/lib/query/provider";
import { spacing, useAppTheme } from "@/theme";
import {
  useGuideCatalogEntry,
  usePlaceSummary,
} from "@/features/places/queries";
import { TripAccess } from "@/features/trips/access";
import {
  includesStop,
  TripDayChoices,
  useAddTripStop,
} from "@/features/trips/trip-destinations";
import { tripDates } from "@/features/trips/model";

function ChooseDay({
  owner,
  tripId,
  place,
  areaSlugs,
}: {
  owner: string;
  tripId: string;
  place: string;
  areaSlugs: string[];
}) {
  const router = useRouter();
  const { colors, typography } = useAppTheme();
  const trip = useQuery({
    queryKey: tripKey(owner, tripId),
    queryFn: ({ signal }) => getTrip(api, owner, tripId, signal),
  });
  const [selected, setSelected] = useState<string>();
  const [added, setAdded] = useState(false);
  const action = useAddTripStop(owner);
  // Dismiss after the write guard has been released by the rendered state.
  useEffect(() => {
    if (added && !action.busy) router.back();
  }, [action.busy, added, router]);
  if (
    trip.error instanceof ApiError &&
    [401, 403, 404].includes(trip.error.status)
  )
    return <StatusPanel title="Itinerary unavailable" />;
  if (!trip.data)
    return (
      <StatusPanel
        title={trip.isError ? "Couldn’t load days" : "Loading days"}
        loading={trip.isPending && !trip.isPaused}
        onRetry={trip.isError ? () => void trip.refetch() : undefined}
      />
    );
  const current = trip.data;
  if (!current.areas?.slug || !areaSlugs.includes(current.areas.slug))
    return <StatusPanel title="Choose an itinerary in this area" />;
  const day =
    current.itinerary_days.find(({ id }) => selected === id) ??
    current.itinerary_days[0];
  const alreadyAdded = includesStop(current, day.id, place);
  return (
    <View style={{ gap: spacing.md }}>
      <EditorialTitle size="section">{current.title}</EditorialTitle>
      <TripDayChoices
        trip={current}
        selected={day.id}
        onSelect={setSelected}
        disabled={action.busy}
      />
      {!!(alreadyAdded || action.error) && (
        <Text
          accessibilityLiveRegion="polite"
          style={{
            ...typography.body,
            color: action.error ? colors.danger : colors.muted,
          }}
        >
          {action.error || `Already on Day ${day.day_number}`}
        </Text>
      )}
      <Action
        label={`Add to Day ${day.day_number}`}
        disabled={alreadyAdded || added}
        busy={action.busy}
        onPress={async () => {
          if (await action.add(current, day.id, place)) setAdded(true);
        }}
      />
    </View>
  );
}

function OwnedPicker({ owner, id }: { owner: string; id: string }) {
  const router = useRouter();
  const { colors, typography } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  const [selected, select] = useState<string>();
  const place = useQuery({
    queryKey: ["account", owner, "trips", "place-to-add", id],
    queryFn: ({ signal }) =>
      api.get(`/api/v1/places/${id}/`, accountPlaceDetailSchema, {
        auth: "required",
        owner,
        signal,
      }),
  });
  const guide = place.data?.data;
  const summary = usePlaceSummary(id);
  const publishedAreas = guide?.place_areas.length
    ? guide.place_areas
    : summary?.place_areas;
  const catalog = useGuideCatalogEntry(guide, !publishedAreas?.length);
  const placeAreas = publishedAreas?.length
    ? publishedAreas
    : (catalog.data?.place_areas ?? []);
  const library = useInfiniteQuery({
    queryKey: itineraryLibraryKey(owner),
    enabled: place.isSuccess,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getTripLibrary(api, owner, pageParam, signal),
    getNextPageParam: ({ page, pages }) =>
      page < pages ? page + 1 : undefined,
  });
  if (place.isError)
    return (
      <StatusPanel
        title="Destination unavailable"
        onRetry={() => void place.refetch()}
      />
    );
  if (!place.data)
    return (
      <StatusPanel title="Loading destination" loading={!place.isPaused} />
    );
  if (place.data.data.id !== id)
    return <StatusPanel title="Destination unavailable" />;
  if (
    library.error instanceof ApiError &&
    [401, 403].includes(library.error.status)
  )
    return <StatusPanel title="Itineraries unavailable" />;
  const areaNames = new Set(placeAreas.map(({ areas }) => areas.name));
  const areaSlugs = placeAreas.map(({ areas }) => areas.slug);
  if (!areaSlugs.length) {
    if (catalog.isPending)
      return (
        <StatusPanel
          title="Loading destination area"
          loading={!catalog.isPaused}
        />
      );
    if (catalog.isError)
      return (
        <StatusPanel
          title="Couldn’t load the destination area"
          onRetry={() => void catalog.refetch()}
        />
      );
    return (
      <View style={{ gap: spacing.sm }}>
        <StatusPanel
          title="Destination area unavailable"
          message="Open an itinerary and use Add destination to find this place."
        />
        <Action
          label="Open Trips"
          style={{ alignSelf: "flex-start", marginHorizontal: spacing.page }}
          onPress={() => router.navigate("/trips")}
        />
      </View>
    );
  }
  const rows = [
    ...new Map(
      library.data?.pages.flatMap((page) =>
        page.data.map((row) => [row.id, row] as const),
      ),
    ).values(),
  ].filter((row) => areaNames.has(row.area));
  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.page,
        gap: spacing.md,
        paddingBottom: bottom + spacing.xl,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="title">
        {place.data.data.title}
      </EditorialTitle>
      {selected ? (
        <>
          <Action
            label="Choose a different itinerary"
            variant="quiet"
            onPress={() => select(undefined)}
          />
          <ChooseDay
            key={selected}
            owner={owner}
            tripId={selected}
            place={id}
            areaSlugs={areaSlugs}
          />
        </>
      ) : (
        <>
          {library.isPending ? (
            <StatusPanel
              title={
                library.isPaused
                  ? "Connect to load itineraries"
                  : "Loading itineraries"
              }
              loading={!library.isPaused}
            />
          ) : library.isError && !library.data ? (
            <StatusPanel
              title="Couldn’t load itineraries"
              onRetry={() => void library.refetch()}
            />
          ) : !rows.length && !library.hasNextPage ? (
            <Text style={{ ...typography.body, color: colors.muted }}>
              Create an itinerary in{" "}
              {Array.from(areaNames).join(" or ") || "this destination’s area"}{" "}
              to add this stop.
            </Text>
          ) : (
            <Text style={{ ...typography.body, color: colors.muted }}>
              Choose an itinerary
            </Text>
          )}
          {rows.map((row) => (
            <View key={row.id}>
              <Action
                label={row.title}
                variant="secondary"
                trailingIcon="chevron"
                onPress={() => select(row.id)}
              />
              <Text
                style={{
                  ...typography.caption,
                  color: colors.muted,
                  marginTop: spacing.xs,
                }}
              >
                {row.area} · {tripDates(row.start_date, row.end_date)}
              </Text>
            </View>
          ))}
          {library.hasNextPage && (
            <Action
              label="Load more itineraries"
              variant="quiet"
              busy={library.isFetchingNextPage}
              onPress={() => void library.fetchNextPage()}
            />
          )}
        </>
      )}
    </ScrollView>
  );
}

export default function AddPlaceRoute() {
  const { id } = useLocalSearchParams();
  const { verifiedOwner: owner, premium } = useAccount();
  const place = tripIdSchema.safeParse(id);
  if (!owner || !premium || Platform.OS === "web") return <TripAccess />;
  return place.success ? (
    <OwnedPicker key={owner + place.data} owner={owner} id={place.data} />
  ) : (
    <StatusPanel title="Destination unavailable" />
  );
}
