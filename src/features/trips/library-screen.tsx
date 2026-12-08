import { router, useIsFocused } from "expo-router";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { NetworkStateType, useNetworkState } from "expo-network";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  useWindowDimensions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type FlatListProps,
} from "react-native";
import Animated, {
  LinearTransition,
  ReduceMotion,
} from "react-native-reanimated";
import { PhotoShade } from "@/components/photo-shade";
import { Action } from "@/components/action";
import { useAppDialog } from "@/components/app-dialog";
import { FeatureHelp } from "@/components/feature-help";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { RoundAction } from "@/components/round-action";
import { StatusPanel } from "@/components/status-panel";
import { useTabHeader } from "@/components/tab-header";
import { ApiError } from "@/lib/api/client";
import {
  getTripLibrary,
  getTrip,
  deleteTrip,
  itineraryLibraryKey,
  tripKey,
  type TripSummary,
} from "@/lib/api/trips";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { api, useAccount } from "@/lib/query/provider";
import { brand, radius, spacing, useAppTheme } from "@/theme";
import { TripAccess } from "./access";
import { tripDates } from "./model";
import { TripCover } from "./trip-cover";
import { isTripPhotoSource } from "./trip-photo";
import { PlannerHint, usePlannerHelp } from "./planner-tips";

const viewabilityConfig = {
  itemVisiblePercentThreshold: 70,
  minimumViewTime: 180,
};
const tripReflow = LinearTransition.duration(160).reduceMotion(
  ReduceMotion.System,
);

function AddItinerary({ empty = false }: { empty?: boolean }) {
  return (
    <Action
      label={empty ? "Start planning" : "Add itinerary"}
      compact
      trailingIcon="add"
      onPress={() => router.push("/trip-form")}
    />
  );
}

function LibraryHeader() {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing.sm,
        paddingHorizontal: spacing.page,
        paddingVertical: spacing.sm,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="title">
        My itineraries
      </EditorialTitle>
      <FeatureHelp feature="Itineraries" />
    </View>
  );
}

function TripRow({
  trip,
  animate,
  coverTick,
  onManage,
  pending,
}: {
  trip: TripSummary;
  animate: boolean;
  coverTick: number;
  onManage: () => void;
  pending: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const { width } = useWindowDimensions();
  const [coverHeight, setCoverHeight] = useState(0);
  const cardWidth = width - 2 * spacing.page;
  const minimumCoverHeight = Math.min(154, Math.max(100, cardWidth / 2.8));
  const dates = tripDates(trip.start_date, trip.end_date, true);
  const count = `${trip.day_count} ${trip.day_count === 1 ? "day" : "days"} · ${trip.stop_count} ${trip.stop_count === 1 ? "stop" : "stops"}`;
  const hasPhoto = [trip.image, ...(trip.images ?? [])].some(isTripPhotoSource);
  return (
    <View
      style={{
        marginHorizontal: spacing.page,
        marginBottom: spacing.sm,
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.surface,
        overflow: "hidden",
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[trip.title, trip.area, dates, count].join(", ")}
        disabled={pending}
        onLongPress={onManage}
        onPress={() =>
          router.push({ pathname: "/trip/[id]", params: { id: trip.id } })
        }
        style={({ pressed }) => ({
          opacity: pressed ? 0.94 : 1,
          backgroundColor: pressed ? colors.raised : colors.surface,
        })}
      >
        <View
          onLayout={
            hasPhoto
              ? (event) => setCoverHeight(event.nativeEvent.layout.height)
              : undefined
          }
          style={{
            minHeight: hasPhoto ? minimumCoverHeight : undefined,
            justifyContent: hasPhoto ? "flex-end" : "center",
            padding: spacing.md,
            paddingEnd: 48 + spacing.md + spacing.sm,
            backgroundColor: hasPhoto ? brand.photoInk : colors.raised,
          }}
        >
          {hasPhoto && (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <TripCover
                trip={trip}
                animate={animate}
                tick={coverTick}
                size={cardWidth}
                aspectRatio={cardWidth / (coverHeight || minimumCoverHeight)}
              />
              <PhotoShade />
            </View>
          )}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
            }}
          >
            {!hasPhoto && <Icon name="trips" size={22} color={colors.accent} />}
            <View style={{ flex: 1, gap: 2 }}>
              <EditorialTitle
                size="card"
                color={hasPhoto ? brand.photoPanel : colors.text}
              >
                {trip.title}
              </EditorialTitle>
              {!!trip.area && (
                <Text
                  style={{
                    ...typography.caption,
                    color: hasPhoto ? brand.photoPanel : colors.muted,
                  }}
                >
                  {trip.area}
                </Text>
              )}
            </View>
          </View>
        </View>
        <View
          style={{
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            gap: spacing.sm,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <View
            style={{
              flex: 1,
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "baseline",
              columnGap: spacing.sm,
              rowGap: 2,
            }}
          >
            <Text
              style={{
                ...typography.caption,
                color: colors.muted,
                fontVariant: ["tabular-nums"],
              }}
            >
              {dates}
            </Text>
            <Text
              style={{
                ...typography.captionStrong,
                color: colors.text,
                fontVariant: ["tabular-nums"],
              }}
            >
              {count}
            </Text>
          </View>
          <Icon name="chevron" size={18} color={colors.accent} />
        </View>
      </Pressable>
      <RoundAction
        icon="more"
        label={`Manage ${trip.title}`}
        onPress={onManage}
        busy={pending}
        color={colors.accent}
        style={{
          position: "absolute",
          top: spacing.sm,
          right: spacing.sm,
          backgroundColor: colors.surface,
        }}
      />
    </View>
  );
}

function OwnedLibrary({ owner }: { owner: string }) {
  const { headerInset, onScroll } = useTabHeader();
  const showDialog = useAppDialog();
  const client = useQueryClient();
  const active = useRef<AbortController | null>(null);
  const [deleting, setDeleting] = useState<string>();
  useEffect(() => () => active.current?.abort(), []);
  const focused = useIsFocused();
  const { height } = useWindowDimensions();
  const { colors } = useAppTheme();
  const network = useNetworkState();
  const { reduceMotion, screenReader } = useAccessibilityPreferences();
  const [foreground, setForeground] = useState(
    AppState.currentState === "active",
  );
  const [visible, setVisible] = useState<Set<string>>(new Set());
  const [coverTick, setCoverTick] = useState(0);
  const onViewableItemsChanged = useCallback<
    NonNullable<FlatListProps<TripSummary>["onViewableItemsChanged"]>
  >(({ viewableItems }) => {
    setVisible((current) => {
      if (
        current.size === viewableItems.length &&
        viewableItems.every(({ item }) => current.has(item.id))
      )
        return current;
      return new Set(viewableItems.map(({ item }) => item.id));
    });
  }, []);
  useEffect(() => {
    const listener = AppState.addEventListener("change", (next) =>
      setForeground(next === "active"),
    );
    return () => listener.remove();
  }, []);
  const query = useInfiniteQuery({
    queryKey: itineraryLibraryKey(owner),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getTripLibrary(api, owner, pageParam, signal),
    getNextPageParam: ({ page, pages }) =>
      page < pages ? page + 1 : undefined,
  });
  const empty =
    query.isSuccess && !query.data.pages.some((page) => page.data.length);
  const help = usePlannerHelp(empty ? ["create"] : []);
  const animated =
    focused &&
    foreground &&
    reduceMotion === false &&
    !screenReader &&
    network.isInternetReachable === true &&
    (network.type === NetworkStateType.WIFI ||
      network.type === NetworkStateType.ETHERNET);
  const rotating = animated && visible.size > 0;
  useEffect(() => {
    if (!rotating) return;
    const timer = setInterval(() => setCoverTick((tick) => tick + 1), 3000);
    return () => clearInterval(timer);
  }, [rotating]);
  if (
    query.error instanceof ApiError &&
    [401, 403].includes(query.error.status)
  )
    return (
      <View style={{ paddingTop: headerInset }}>
        <LibraryHeader />
        <StatusPanel
          title="Itineraries unavailable"
          message={query.error.message}
          onRetry={() => void query.refetch()}
        />
      </View>
    );
  const rows = [
    ...new Map(
      query.data?.pages.flatMap((page) =>
        page.data.map((row) => [row.id, row] as const),
      ),
    ).values(),
  ];
  async function remove(trip: TripSummary) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setDeleting(trip.id);
    try {
      const current = await getTrip(api, owner, trip.id, controller.signal);
      await deleteTrip(api, owner, current, controller.signal);
      client.removeQueries({ queryKey: tripKey(owner, trip.id), exact: true });
      await client.invalidateQueries({ queryKey: itineraryLibraryKey(owner) });
    } catch (error) {
      if (!controller.signal.aborted)
        showDialog(
          "Couldn’t delete itinerary",
          error instanceof ApiError
            ? error.message
            : "Try again when you’re connected.",
        );
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setDeleting(undefined);
    }
  }
  function confirmDelete(trip: TripSummary) {
    if (active.current) return;
    showDialog(
      "Delete itinerary?",
      `“${trip.title}” and all of its stops will be deleted.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete itinerary",
          style: "destructive",
          onPress: () => void remove(trip),
        },
      ],
    );
  }
  function manage(trip: TripSummary) {
    if (active.current) return;
    const edit = () =>
      router.push({ pathname: "/trip-form", params: { id: trip.id } });
    showDialog(trip.title, undefined, [
      { text: "Edit", onPress: edit },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => confirmDelete(trip),
      },
      { text: "Cancel", style: "cancel" },
    ]);
  }
  return (
    <Animated.FlatList
      itemLayoutAnimation={tripReflow}
      onScroll={onScroll}
      scrollEventThrottle={16}
      contentContainerStyle={{
        paddingTop: headerInset,
        paddingBottom: spacing.xl,
        flexGrow: empty ? 1 : undefined,
      }}
      data={rows}
      keyExtractor={(row) => row.id}
      renderItem={({ item }) => (
        <TripRow
          trip={item}
          animate={animated && visible.has(item.id)}
          coverTick={coverTick}
          pending={deleting === item.id}
          onManage={() => manage(item)}
        />
      )}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={viewabilityConfig}
      ListHeaderComponent={
        <View>
          <LibraryHeader />
          {(rows.length > 0 || (query.isPending && !query.isPaused)) && (
            <View
              style={{
                paddingHorizontal: spacing.page,
                paddingBottom: spacing.sm,
                alignItems: "flex-start",
              }}
            >
              {query.isPending ? (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    width: 128,
                    height: 44,
                    borderRadius: radius.control,
                    backgroundColor: colors.raised,
                  }}
                />
              ) : (
                <AddItinerary />
              )}
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        query.isPending ? (
          <View style={{ marginHorizontal: spacing.page }}>
            <StatusPanel
              title={
                query.isPaused
                  ? "Connect to load itineraries"
                  : "Loading itineraries"
              }
              inset={false}
              loading={!query.isPaused}
              skeleton="itineraries"
            />
          </View>
        ) : query.isError ? (
          <StatusPanel
            title="Couldn’t load itineraries"
            onRetry={() => void query.refetch()}
          />
        ) : (
          <View
            style={{
              marginHorizontal: spacing.page,
              gap: spacing.md,
              padding: spacing.lg,
              borderRadius: radius.card,
              backgroundColor: colors.surface,
              alignItems: "center",
              justifyContent: "center",
              minHeight: height * 0.48,
            }}
          >
            <View
              style={{
                width: 56,
                height: 56,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: radius.control,
                backgroundColor: colors.raised,
              }}
            >
              <Icon name="map" color={colors.accent} size={26} />
            </View>
            <EditorialTitle accessibilityRole="header" size="section">
              No itineraries yet
            </EditorialTitle>
            <PlannerHint step={help.step} target="create" />
            <View style={{ alignItems: "center" }}>
              <AddItinerary empty />
              {help.action}
            </View>
          </View>
        )
      }
      ListFooterComponent={
        query.hasNextPage ? (
          <View style={{ marginHorizontal: spacing.page }}>
            <Action
              variant="secondary"
              label={
                query.isFetchNextPageError
                  ? "Retry loading more"
                  : "Load more itineraries"
              }
              busy={query.isFetching}
              onPress={() => void query.fetchNextPage()}
            />
          </View>
        ) : undefined
      }
    />
  );
}

export function TripLibraryScreen() {
  const { verifiedOwner: owner, premium } = useAccount();
  const { headerInset, onScroll } = useTabHeader();
  return owner && premium && Platform.OS !== "web" ? (
    <OwnedLibrary key={owner} owner={owner} />
  ) : (
    <Animated.ScrollView
      contentContainerStyle={{ paddingTop: headerInset }}
      onScroll={onScroll}
      scrollEventThrottle={16}
    >
      <LibraryHeader />
      <TripAccess inLibrary />
    </Animated.ScrollView>
  );
}
