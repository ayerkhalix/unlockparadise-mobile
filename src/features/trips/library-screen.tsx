import { router, useIsFocused } from "expo-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import { getTripLibrary, type TripSummary } from "@/lib/api/trips";
import { api, useAccount } from "@/lib/query/provider";
import { radius, spacing, typography, useAppTheme } from "@/theme";
import { TripAccess } from "./access";
import { tripDates } from "./model";
import { TripPhoto } from "./trip-photo";

export const itineraryLibraryKey = (owner: string) =>
  ["account", owner, "trips", "library"] as const;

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

function TripRow({ trip, focused }: { trip: TripSummary; focused: boolean }) {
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
        {trip.image && focused ? (
          <TripPhoto source={trip.image} size={68} label={trip.title} />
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
  const query = useInfiniteQuery({
    queryKey: itineraryLibraryKey(owner),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getTripLibrary(api, owner, pageParam, signal),
    getNextPageParam: ({ page, pages }) =>
      page < pages ? page + 1 : undefined,
  });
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
      renderItem={({ item }) => <TripRow trip={item} focused={focused} />}
      ListHeaderComponent={LibraryHeader}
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
          <StatusPanel
            title="No itineraries yet"
            message="Create a trip on the Unlock Paradise website to open it here."
          />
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
