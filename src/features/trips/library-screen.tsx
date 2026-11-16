import { router, useIsFocused } from "expo-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { NetworkStateType, useNetworkState } from "expo-network";
import { useCallback, useEffect, useState } from "react";
import {
  AppState,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  type FlatListProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import {
  getTripLibrary,
  itineraryLibraryKey,
  type TripSummary,
} from "@/lib/api/trips";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { api, useAccount } from "@/lib/query/provider";
import { radius, spacing, typography, useAppTheme } from "@/theme";
import { TripAccess } from "./access";
import { tripDates } from "./model";
import { TripCover } from "./trip-cover";
import { PlannerHint, usePlannerHelp } from "./planner-tips";

const viewabilityConfig = {
  itemVisiblePercentThreshold: 70,
  minimumViewTime: 180,
};

function AddItinerary() {
  return (
    <Action
      label="Add itinerary"
      trailingIcon="add"
      onPress={() => router.push("/trip-form")}
    />
  );
}

function LibraryHeader() {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        padding: spacing.page,
        paddingTop: insets.top + spacing.page,
        gap: spacing.xs,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="display">
        My itineraries
      </EditorialTitle>
      <Text style={{ ...typography.body, color: colors.muted }}>
        Organize your trips here
      </Text>
    </View>
  );
}

function TripRow({ trip, animate }: { trip: TripSummary; animate: boolean }) {
  const { colors } = useAppTheme();
  const dates = tripDates(trip.start_date, trip.end_date);
  const count = `${trip.day_count} ${trip.day_count === 1 ? "day" : "days"} · ${trip.stop_count} ${trip.stop_count === 1 ? "stop" : "stops"}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[trip.title, trip.area, dates, count].join(", ")}
      onPress={() =>
        router.push({ pathname: "/trip/[id]", params: { id: trip.id } })
      }
      style={({ pressed }) => ({
        marginHorizontal: spacing.page,
        marginBottom: spacing.md,
        borderRadius: radius.card,
        borderCurve: "continuous",
        backgroundColor: pressed ? colors.raised : colors.surface,
        padding: spacing.md,
        flexDirection: "row",
        gap: spacing.md,
        alignItems: "center",
      })}
    >
      <View
        style={{
          width: 68,
          height: 68,
          borderRadius: radius.control,
          overflow: "hidden",
          backgroundColor: colors.raised,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {trip.image || trip.images?.length ? (
          <TripCover trip={trip} animate={animate} />
        ) : (
          <Icon name="trips" size={22} color={colors.accent} />
        )}
      </View>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <EditorialTitle size="card">{trip.title}</EditorialTitle>
        <Text style={{ ...typography.caption, color: colors.muted }}>
          {trip.area} · {dates}
        </Text>
        <Text style={{ ...typography.caption, color: colors.muted }}>
          {count}
        </Text>
      </View>
      <Icon name="chevron" size={16} color={colors.muted} />
    </Pressable>
  );
}

function OwnedLibrary({ owner }: { owner: string }) {
  const focused = useIsFocused();
  const { colors } = useAppTheme();
  const network = useNetworkState();
  const { reduceMotion, screenReader } = useAccessibilityPreferences();
  const [foreground, setForeground] = useState(
    AppState.currentState === "active",
  );
  const [visible, setVisible] = useState<Set<string>>(new Set());
  const onViewableItemsChanged = useCallback<
    NonNullable<FlatListProps<TripSummary>["onViewableItemsChanged"]>
  >(({ viewableItems }) => {
    setVisible(new Set(viewableItems.map(({ item }) => item.id)));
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
  if (
    query.error instanceof ApiError &&
    [401, 403].includes(query.error.status)
  )
    return (
      <View>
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
  return (
    <FlatList
      contentContainerStyle={{ paddingBottom: spacing.xl }}
      data={rows}
      keyExtractor={(row) => row.id}
      renderItem={({ item }) => (
        <TripRow trip={item} animate={animated && visible.has(item.id)} />
      )}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={viewabilityConfig}
      ListHeaderComponent={
        <View>
          <LibraryHeader />
          {!!rows.length && (
            <View
              style={{
                paddingHorizontal: spacing.page,
                paddingBottom: spacing.md,
                alignItems: "flex-start",
              }}
            >
              <AddItinerary />
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        query.isPending ? (
          <StatusPanel
            title={
              query.isPaused
                ? "Connect to load itineraries"
                : "Loading itineraries"
            }
            loading={!query.isPaused}
          />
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
            <View style={{ alignItems: "flex-start" }}>
              <AddItinerary />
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
  return owner && premium && Platform.OS !== "web" ? (
    <OwnedLibrary key={owner} owner={owner} />
  ) : (
    <ScrollView>
      <LibraryHeader />
      <TripAccess />
    </ScrollView>
  );
}
