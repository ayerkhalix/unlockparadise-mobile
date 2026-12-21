import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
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
import { EditorialTitle } from "@/components/editorial-title";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import { accountPlaceDetailSchema } from "@/lib/api/places";
import {
  getTrip,
  existingStopDay,
  tripIdSchema,
  tripKey,
  type StopDraft,
} from "@/lib/api/trips";
import { api, useAccount } from "@/lib/query/provider";
import { itineraryLibraryOptions } from "@/lib/query/travel-library";
import { radius, spacing, useAppTheme } from "@/theme";
import {
  useGuideCatalogEntry,
  usePlaceSummary,
} from "@/features/places/queries";
import { TripAccess } from "@/features/trips/access";
import {
  TripDayChoices,
  useAddTripStop,
} from "@/features/trips/trip-destinations";
import { tripDates } from "@/features/trips/model";
import { TimeEditor } from "@/features/trips/time-editor";

function ChooseDay({
  owner,
  tripId,
  place,
  areaSlugs,
  initialDay,
  fromExplore,
}: {
  owner: string;
  tripId: string;
  place: string;
  areaSlugs: string[];
  initialDay?: string;
  fromExplore: boolean;
}) {
  const router = useRouter();
  const { colors, typography } = useAppTheme();
  const trip = useQuery({
    queryKey: tripKey(owner, tripId),
    queryFn: ({ signal }) => getTrip(api, owner, tripId, signal),
  });
  const [selected, setSelected] = useState(initialDay);
  const [added, setAdded] = useState<{ day: string; stop?: string }>();
  const [draft, setDraft] = useState<StopDraft>({
    notes: "",
    start_time: null,
    end_time: null,
  });
  const [timed, setTimed] = useState(false);
  const action = useAddTripStop(owner);
  // Dismiss after the write guard has been released by the rendered state.
  useEffect(() => {
    if (!added || action.busy) return;
    if (fromExplore) {
      router.dismissTo({
        pathname: "/trip/[id]",
        params: { id: tripId, day: added.day, stop: added.stop, added: "1" },
      });
    } else {
      router.back();
    }
  }, [action.busy, added, fromExplore, router, tripId]);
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
  const alreadyAdded = existingStopDay(current, place);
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
          {action.error || `Already on Day ${alreadyAdded?.day_number}`}
        </Text>
      )}
      {!alreadyAdded && (
        <>
          <View style={{ gap: spacing.xs }}>
            <Text style={{ ...typography.labelStrong, color: colors.text }}>
              Visit time
            </Text>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: spacing.xs,
              }}
            >
              <Action
                label="Set time"
                compact
                variant={timed ? "primary" : "secondary"}
                disabled={action.busy}
                onPress={() => {
                  Keyboard.dismiss();
                  setTimed(true);
                }}
              />
              <Action
                label="Flexible"
                compact
                variant={timed ? "secondary" : "primary"}
                disabled={action.busy}
                onPress={() => {
                  setTimed(false);
                  setDraft((current) => ({
                    ...current,
                    start_time: null,
                    end_time: null,
                  }));
                }}
              />
            </View>
            {timed && (
              <TimeEditor
                draft={draft}
                onChange={(change) => {
                  if (change.start_time === null && change.end_time === null)
                    setTimed(false);
                  setDraft((current) => ({ ...current, ...change }));
                }}
              />
            )}
          </View>
          <View style={{ gap: spacing.xs }}>
            <Text style={{ ...typography.labelStrong, color: colors.text }}>
              Note (optional)
            </Text>
            <TextInput
              accessibilityLabel="Stop note"
              multiline
              maxLength={2000}
              value={draft.notes}
              editable={!action.busy}
              onChangeText={(notes) =>
                setDraft((current) => ({ ...current, notes }))
              }
              placeholder="Add a reminder or detail"
              placeholderTextColor={colors.muted}
              style={{
                ...typography.body,
                color: colors.text,
                minHeight: 86,
                textAlignVertical: "top",
                padding: spacing.md,
                borderRadius: radius.control,
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.surface,
              }}
            />
          </View>
        </>
      )}
      <Action
        label="Add destination"
        disabled={
          !!alreadyAdded ||
          !!added ||
          (timed &&
            (!draft.start_time ||
              !draft.end_time ||
              draft.start_time >= draft.end_time))
        }
        busy={action.busy}
        onPress={async () => {
          Keyboard.dismiss();
          const result = await action.add(current, day.id, place, draft);
          if (result) setAdded({ day: day.id, stop: result.stopId });
        }}
      />
    </View>
  );
}

function OwnedPicker({
  owner,
  id,
  trip,
  day,
  fromExplore,
}: {
  owner: string;
  id: string;
  trip?: string;
  day?: string;
  fromExplore: boolean;
}) {
  const router = useRouter();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const keyboard = useInputReveal(scroll);
  const { colors, typography } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  const [selected, select] = useState(trip);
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
  const { data: summary } = usePlaceSummary(id, false);
  const publishedAreas = guide?.place_areas.length
    ? guide.place_areas
    : summary?.place_areas;
  const catalog = useGuideCatalogEntry(guide, !publishedAreas?.length);
  const placeAreas = publishedAreas?.length
    ? publishedAreas
    : (catalog.data?.place_areas ?? []);
  const library = useInfiniteQuery({
    ...itineraryLibraryOptions(owner),
    enabled: place.isSuccess && !fromExplore,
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
      ref={scroll}
      {...keyboard.scrollProps}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
      contentContainerStyle={{
        padding: spacing.page,
        gap: spacing.md,
        paddingBottom: bottom + spacing.xl + keyboard.keyboardOverlap,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="title">
        {place.data.data.title}
      </EditorialTitle>
      {selected ? (
        <>
          {!fromExplore && (
            <Action
              label="Choose a different itinerary"
              variant="quiet"
              onPress={() => select(undefined)}
            />
          )}
          <ChooseDay
            key={selected}
            owner={owner}
            tripId={selected}
            place={id}
            areaSlugs={areaSlugs}
            initialDay={selected === trip ? day : undefined}
            fromExplore={fromExplore}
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
  const { id, trip, day, source } = useLocalSearchParams();
  const itinerary = tripIdSchema.safeParse(trip).data;
  const { verifiedOwner: owner, premium } = useAccount();
  const place = tripIdSchema.safeParse(id);
  if (!owner || !premium || Platform.OS === "web") return <TripAccess />;
  return place.success ? (
    <OwnedPicker
      key={owner + place.data}
      owner={owner}
      id={place.data}
      trip={itinerary}
      fromExplore={source === "explore" && !!itinerary}
      day={tripIdSchema.safeParse(day).data}
    />
  ) : (
    <StatusPanel title="Destination unavailable" />
  );
}
