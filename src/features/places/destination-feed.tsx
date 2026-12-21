import { useState, type ReactElement, type ReactNode } from "react";
import {
  Text,
  View,
  useWindowDimensions,
  type FlatListProps,
} from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useIsFocused, useRouter } from "expo-router";
import { GestureDetector } from "react-native-gesture-handler";
import Animated from "react-native-reanimated";
import type { SheetScroll } from "@/components/snap-sheet";
import { StatusPanel } from "@/components/status-panel";
import {
  useCollection,
  useCollectionAction,
} from "@/features/saved/collection-queries";
import type { PlaceSummary } from "@/lib/api/places";
import type { DiscoveryFilters } from "@/lib/api/discovery-filters";
import { useAccount } from "@/lib/query/provider";
import { spacing, useAppTheme } from "@/theme";
import { PlaceCard } from "./place-card";
import { memberCovers } from "./gallery-media";
import { rememberPlaceSummary, useTravelTimePlaces } from "./queries";
import { Action } from "@/components/action";

export function DestinationFeed({
  area = "",
  category = "",
  search = "",
  filters,
  expected,
  header,
  idleContent,
  scroll,
  compact = false,
  headerInset = 0,
  onScroll,
}: {
  area?: string;
  category?: string;
  search?: string;
  filters?: DiscoveryFilters;
  expected?: number;
  header?: ReactNode;
  idleContent?: ReactElement;
  scroll?: SheetScroll;
  compact?: boolean;
  headerInset?: number;
  onScroll?: FlatListProps<PlaceSummary>["onScroll"];
}) {
  const router = useRouter();
  const { width, height, fontScale } = useWindowDimensions();
  const { colors, typography } = useAppTheme();
  const focused = useIsFocused();
  const [activeGallery, setActiveGallery] = useState<string>();
  const client = useQueryClient();
  const { verifiedOwner, premium } = useAccount();
  const owner = premium ? verifiedOwner : undefined;
  const idle = idleContent !== undefined;
  const query = useTravelTimePlaces(
    area,
    category,
    search,
    expected,
    owner,
    !idle,
    filters,
  );
  const bucket = useCollection("bucketlist", focused && !idle);
  const collection = useCollectionAction();
  const rows = idle ? [] : (query.data ?? []);
  const saved = new Set(bucket.data?.data.map((entry) => entry.place_id));
  const frame = Math.min(width, 600);
  const cardWidth = frame - 2 * spacing.page;
  const photoHeight = Math.min(
    308,
    cardWidth / 1.45,
    Math.max(170, height * 0.36),
  );
  const stackedActions = fontScale >= 1.3 || width < 340;

  function open(place: PlaceSummary, itinerary: boolean) {
    rememberPlaceSummary(client, place, owner);
    router.push({
      pathname: itinerary ? "/trip-add-place" : "/place/[id]",
      params: { id: place.id },
    });
  }

  const props = {
    data: rows,
    keyExtractor: (place) => place.id,
    style: { width: frame, flex: 1, alignSelf: "center" },
    contentContainerStyle: {
      paddingTop: headerInset,
      paddingBottom: idle ? 0 : spacing.lg,
    },
    keyboardShouldPersistTaps: "handled",
    keyboardDismissMode: "on-drag",
    initialNumToRender: 3,
    maxToRenderPerBatch: 3,
    windowSize: 5,
    ItemSeparatorComponent: () => (
      <View style={{ height: compact ? spacing.sm : spacing.md }} />
    ),
    ListHeaderComponent: (
      <View style={{ paddingBottom: idle ? 0 : spacing.md }}>
        {header}
        {!idle && collection.error && (
          <Text
            accessibilityRole="alert"
            style={{
              ...typography.caption,
              color: colors.danger,
              paddingHorizontal: spacing.page,
            }}
          >
            {collection.error}
          </Text>
        )}
      </View>
    ),
    ListEmptyComponent: idleContent ?? (
      <StatusPanel
        title={
          query.isPending
            ? query.isPaused
              ? "Connect to browse destinations"
              : "Loading destinations"
            : query.isError
              ? "Couldn’t load destinations"
              : "No destinations found"
        }
        loading={query.isPending && !query.isPaused}
        skeleton="destination"
        skeletonHeight={photoHeight}
        onRetry={query.isError ? () => void query.refetch() : undefined}
      />
    ),
    renderItem: ({ item, index }) => {
      const isSaved = saved.has(item.id);
      return (
        <View style={{ paddingHorizontal: spacing.page }}>
          <PlaceCard
            key={item.id}
            place={item}
            width={cardWidth}
            accountMedia={!!owner}
            coverBatch={owner ? memberCovers(rows, index) : undefined}
            compact={compact}
            prioritizeCover={index === 0}
            preloadGallery={focused && activeGallery === item.id}
            onGalleryIntent={() => setActiveGallery(item.id)}
            aspectRatio={cardWidth / photoHeight}
            onPress={() => open(item, false)}
            restricted={item.vip_content && !owner}
            actions={
              owner && (
                <View
                  style={{
                    flexDirection: stackedActions ? "column" : "row",
                    gap: spacing.sm,
                  }}
                >
                  <Action
                    label={
                      isSaved ? "Remove from Bucketlist" : "Add to Bucketlist"
                    }
                    displayLabel={isSaved ? "" : "Bucketlist"}
                    variant="secondary"
                    compact={compact}
                    style={{
                      flex: stackedActions ? undefined : 1,
                      paddingHorizontal: spacing.sm,
                      borderColor: colors.accent,
                    }}
                    trailingIcon={isSaved ? "bucketChecked" : "bucket"}
                    selected={isSaved}
                    busy={collection.busy === item.id}
                    disabled={
                      !bucket.data ||
                      Boolean(collection.busy && collection.busy !== item.id)
                    }
                    onPress={(event) =>
                      void collection.change(
                        item.id,
                        [isSaved ? "unsave" : "save"],
                        event.nativeEvent,
                      )
                    }
                  />
                  <Action
                    label="Add to Itinerary"
                    variant="secondary"
                    compact={compact}
                    style={{
                      flex: stackedActions ? undefined : 1,
                      paddingHorizontal: spacing.sm,
                      borderColor: colors.accent,
                    }}
                    trailingIcon="trips"
                    onPress={() => open(item, true)}
                  />
                </View>
              )
            }
          />
        </View>
      );
    },
  } satisfies FlatListProps<PlaceSummary>;

  return scroll ? (
    <GestureDetector gesture={scroll.gesture}>
      <Animated.FlatList
        {...props}
        nestedScrollEnabled
        removeClippedSubviews={false}
        scrollEnabled={scroll.enabled}
        onScroll={scroll.onScroll}
        scrollEventThrottle={16}
      />
    </GestureDetector>
  ) : (
    <Animated.FlatList
      {...props}
      onScroll={onScroll}
      scrollEventThrottle={16}
    />
  );
}
