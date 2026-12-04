import {
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  FlatList,
  Pressable,
  Text,
  View,
  useWindowDimensions,
  type FlatListProps,
} from "react-native";
import { useIsFocused, useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { PageControls } from "@/components/page-controls";
import { StatusPanel } from "@/components/status-panel";
import { useTabHeader } from "@/components/tab-header";
import { rememberPlaceSummary, usePlaces } from "@/features/places/queries";
import { useCollection } from "@/features/saved/collection-queries";
import type { CollectionEntry } from "@/lib/api/collections";
import { publicPhotos, type PlaceSummary } from "@/lib/api/places";
import type { TravelerInterest } from "@/lib/api/traveler";
import { useAccount } from "@/lib/query/provider";
import { resolveTravelerTheme } from "@/lib/traveler-theme";
import { brand, radius, spacing, useAppTheme } from "@/theme";
import { ProfileAvatar } from "./avatar";
import { ProfileCollection } from "./profile-collection";
import { ProfileIdentity } from "./profile-identity";
import { useTraveler } from "./profile-queries";
import { TravelerScenery } from "./traveler-scenery";
import { ExplorerPlusPreview } from "./explorer-plus-preview";

const travelerCategories: Record<TravelerInterest, string[]> = {
  beach: ["beaches", "islands"],
  river: ["rivers", "waterfalls"],
  mountain: ["mountain-hikes"],
  culture: ["others"],
  food: ["restaurants"],
  coffee: ["coffee"],
};
const visibleProfilePage = { itemVisiblePercentThreshold: 60 };

export function MemberProfile() {
  const router = useRouter();
  const { colors, typography } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const { headerInset, onScroll } = useTabHeader();
  const frame = Math.min(width, 720);
  const cardWidth = frame - spacing.page * 2;
  const { profile, premium, verifiedOwner } = useAccount();
  const traveler = useTraveler();
  const bucket = useCollection("bucketlist", premium);
  const portfolio = useCollection("portfolio", premium);
  const focused = useIsFocused();
  const [collection, setCollection] = useState<"bucketlist" | "portfolio">(
    "bucketlist",
  );
  const [visit, setVisit] = useState(0);
  useEffect(() => {
    if (!focused) return;
    const frame = requestAnimationFrame(() =>
      setVisit((previous) => previous + 1),
    );
    return () => cancelAnimationFrame(frame);
  }, [focused]);
  const interests = traveler.data?.interests ?? [];
  const choices = interests.flatMap((interest) => travelerCategories[interest]);
  const category = choices.length
    ? choices[(visit ? visit - 1 : 0) % choices.length]
    : "";
  const reel = usePlaces(
    "",
    category,
    "",
    undefined,
    premium ? verifiedOwner : undefined,
    focused && !traveler.isPending,
  );
  const hasCover = (place: PlaceSummary) => publicPhotos(place).length > 0;
  const publicRecommendation = (place: PlaceSummary) =>
    !place.vip_content && hasCover(place);
  const matches =
    reel.data?.pages[0]?.data.filter(
      premium ? hasCover : publicRecommendation,
    ) ?? [];
  const usePublicFallback =
    !premium && !!category && !reel.isPending && matches.length === 0;
  const fallback = usePlaces(
    "",
    "",
    "",
    undefined,
    undefined,
    focused && usePublicFallback,
  );
  const recommendations = usePublicFallback ? fallback : reel;
  const photos = usePublicFallback
    ? (fallback.data?.pages[0]?.data.filter(publicRecommendation) ?? [])
    : matches;
  const client = useQueryClient();
  const theme = resolveTravelerTheme(interests);
  const collectionQuery = collection === "bucketlist" ? bucket : portfolio;
  const collectionRows =
    collectionQuery.data?.data.filter((entry) => entry.place !== null) ?? [];
  const collectionHref = collection === "bucketlist" ? "/saved" : "/portfolio";
  const collectionName =
    collection === "bucketlist" ? "Bucketlist" : "Portfolio";
  const collectionWidth = cardWidth - 2 * (spacing.sm + 1);
  const viewCollection = (
    <Action
      label={`View all in ${collectionName}`}
      displayLabel="View all"
      variant="quiet"
      compact
      trailingIcon="chevron"
      style={{ marginLeft: "auto" }}
      onPress={() => router.navigate(collectionHref)}
    />
  );
  const joined = profile?.data.created_at
    ? new Date(profile.data.created_at)
    : null;
  const memberSince =
    joined && Number.isFinite(joined.getTime())
      ? new Intl.DateTimeFormat("en-PH", {
          month: "long",
          year: "numeric",
          timeZone: "Asia/Manila",
        }).format(joined)
      : null;
  const splitActions = cardWidth / fontScale >= 270;
  const inlineIdentity = cardWidth / fontScale >= 190;
  const metadata = { ...typography.caption, lineHeight: 18 };
  const open = (place: PlaceSummary) => {
    rememberPlaceSummary(client, place, premium ? verifiedOwner : undefined);
    router.push({ pathname: "/place/[id]", params: { id: place.id } });
  };
  const count = (query: typeof bucket) =>
    query.data ? String(query.data.data.length) : "—";
  const reelStart = photos.length
    ? (visit - 1 + photos.length) % photos.length
    : 0;
  const reelRows = [
    ...photos.slice(reelStart),
    ...photos.slice(0, reelStart),
  ].slice(0, 5);
  return (
    <Animated.ScrollView
      onScroll={onScroll}
      scrollEventThrottle={16}
      contentContainerStyle={{
        width: frame,
        alignSelf: "center",
        paddingTop: headerInset + spacing.sm,
        paddingHorizontal: spacing.page,
        paddingBottom: Math.max(bottom, spacing.xl),
        gap: spacing.md,
      }}
    >
      <View style={{ gap: spacing.sm }}>
        <View
          style={{
            flexDirection: inlineIdentity ? "row" : "column",
            alignItems: "flex-start",
            gap: spacing.md,
          }}
        >
          <View style={{ alignItems: "center" }}>
            <ProfileAvatar size={58} />
            <Text
              style={{
                ...typography.captionStrong,
                fontSize: 11,
                lineHeight: 15,
                color: premium ? colors.gold : colors.accent,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: premium ? brand.explorerPlus : colors.line,
                borderRadius: spacing.sm,
                marginTop: -spacing.xs,
                paddingHorizontal: spacing.sm,
                paddingVertical: 2,
                textAlign: "center",
                overflow: "hidden",
              }}
            >
              {premium ? "Explorer+" : "Explorer"}
            </Text>
          </View>
          <View
            style={{
              flex: inlineIdentity ? 1 : undefined,
              width: inlineIdentity ? undefined : "100%",
            }}
          >
            <EditorialTitle
              size="card"
              accessibilityRole="header"
              style={{ fontSize: 20, lineHeight: 24 }}
            >
              {profile?.data.display_name}
            </EditorialTitle>
            <ProfileIdentity interests={interests} />
            {traveler.isError && (
              <Action
                label="Retry traveler identity"
                variant="quiet"
                onPress={() => void traveler.refetch()}
              />
            )}
            {memberSince && (
              <Text style={{ ...metadata, color: colors.muted }}>
                Member since {memberSince}
              </Text>
            )}
          </View>
        </View>
        <View
          style={{
            flexDirection: splitActions ? "row" : "column",
            gap: spacing.sm,
          }}
        >
          <Action
            label="Edit profile"
            compact
            variant="secondary"
            trailingIcon="edit"
            style={{ flex: splitActions ? 1 : undefined }}
            onPress={() => router.push("/account-settings")}
          />
          <Action
            label={premium ? "My itineraries" : "Explore destinations"}
            displayLabel={!premium && splitActions ? "Explore" : undefined}
            compact
            variant="secondary"
            trailingIcon={premium ? "trips" : "compass"}
            style={{ flex: splitActions ? 1 : undefined }}
            onPress={() =>
              router.navigate(premium ? "/trips" : "/destinations")
            }
          />
        </View>
      </View>
      {premium && (
        <View
          style={{
            flexDirection: "row",
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.line,
            borderRadius: radius.card,
          }}
        >
          {(
            [
              ["Bucketlisted", count(bucket), "bucket", "/saved"],
              ["In Portfolio", count(portfolio), "photos", "/portfolio"],
            ] as const
          ).map(([label, value, icon, href], index) => (
            <Pressable
              key={href}
              accessibilityRole="button"
              accessibilityLabel={`${label}, ${value}`}
              onPress={() => router.push(href)}
              style={({ pressed }) => ({
                flex: 1,
                alignItems: "center",
                paddingVertical: spacing.sm,
                gap: 2,
                borderLeftWidth: index,
                borderColor: colors.line,
                backgroundColor: pressed ? colors.raised : "transparent",
                borderTopLeftRadius: index ? 0 : radius.control,
                borderBottomLeftRadius: index ? 0 : radius.control,
                borderTopRightRadius: index ? radius.control : 0,
                borderBottomRightRadius: index ? radius.control : 0,
              })}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Icon name={icon} size={16} color={colors.accent} />
                <EditorialTitle
                  size="card"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {value}
                </EditorialTitle>
              </View>
              <Text
                style={{
                  ...metadata,
                  color: colors.text,
                  textAlign: "center",
                }}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={{ gap: spacing.sm }}>
        <EditorialTitle size="card" accessibilityRole="header">
          For your next adventure
        </EditorialTitle>
        {!!category && !usePublicFallback && !!reelRows.length && (
          <Text style={{ ...typography.caption, color: colors.muted }}>
            Based on your travel interests
          </Text>
        )}
        {reelRows.length ? (
          <ProfileShelf
            key={`${category}/${visit}`}
            width={cardWidth}
            label="recommendation"
          >
            {reelRows.map((place) => (
              <ProfileCollection
                key={place.id}
                width={cardWidth}
                item={profileCard(place)}
                publicPhoto
                onOpen={() => open(place)}
              />
            ))}
          </ProfileShelf>
        ) : recommendations.isError ? (
          <StatusPanel
            inset={false}
            title="Couldn’t load destinations"
            onRetry={() => void recommendations.refetch()}
          />
        ) : recommendations.isPending ? (
          <StatusPanel
            inset={false}
            title="Loading destinations"
            loading
            skeleton="cover"
          />
        ) : premium ? (
          <View
            style={{
              padding: spacing.md,
              backgroundColor: colors.raised,
              borderRadius: radius.card,
            }}
          >
            <Action
              label="Explore destinations"
              onPress={() => router.navigate("/destinations")}
              variant="secondary"
              trailingIcon="arrow"
            />
          </View>
        ) : (
          <Text style={{ ...typography.body, color: colors.muted }}>
            Recommendations will appear as more public guides are published.
          </Text>
        )}
      </View>
      {premium ? (
        <View
          style={{
            borderWidth: 1,
            borderColor: colors.line,
            borderRadius: radius.sheet,
            borderCurve: "continuous",
            backgroundColor: colors.surface,
            padding: spacing.sm,
            gap: spacing.sm,
          }}
        >
          <View
            accessibilityRole="tablist"
            style={{
              flexDirection: "row",
              gap: spacing.xs,
              borderBottomWidth: 1,
              borderColor: colors.line,
            }}
          >
            {(["bucketlist", "portfolio"] as const).map((kind) => {
              const selected = kind === collection;
              const ink = selected ? colors.accent : colors.text;
              return (
                <Pressable
                  key={kind}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setCollection(kind)}
                  style={({ pressed }) => ({
                    flex: 1,
                    minHeight: 54,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    flexWrap: "wrap",
                    gap: spacing.xs + 2,
                    borderTopLeftRadius: radius.control,
                    borderTopRightRadius: radius.control,
                    borderBottomWidth: 2,
                    borderBottomColor: selected ? colors.accent : "transparent",
                    backgroundColor:
                      selected || pressed ? colors.raised : colors.surface,
                    paddingHorizontal: spacing.xs,
                    paddingVertical: spacing.sm,
                  })}
                >
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: radius.pill,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: selected ? colors.action : colors.raised,
                    }}
                  >
                    <Icon
                      name={kind === "bucketlist" ? "bucket" : "photos"}
                      size={16}
                      color={selected ? colors.onAction : colors.muted}
                    />
                  </View>
                  <Text
                    style={{
                      ...(selected ? typography.labelStrong : typography.label),
                      color: ink,
                      textAlign: "center",
                      flexShrink: 1,
                    }}
                  >
                    {kind === "bucketlist" ? "Bucketlist" : "Portfolio"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {collectionRows.length ? (
            <ProfileShelf
              key={collection}
              width={collectionWidth}
              label={`${collectionName} destination`}
              footerAction={viewCollection}
            >
              {collectionRows.slice(0, 8).map((item) => (
                <ProfileCollection
                  key={item.place_id}
                  item={item}
                  width={collectionWidth}
                />
              ))}
            </ProfileShelf>
          ) : (
            <>
              <View
                style={{
                  overflow: "hidden",
                  padding: spacing.page,
                  borderRadius: radius.card,
                  backgroundColor: colors.raised,
                }}
              >
                <TravelerScenery theme={theme} variant={collection} />
                <StatusPanel
                  skeleton="cover"
                  inset={false}
                  title={
                    collectionQuery.isError
                      ? "Couldn’t load this collection"
                      : collectionQuery.isPending
                        ? "Loading places"
                        : collection === "portfolio"
                          ? "No visits yet"
                          : "Save your next adventure"
                  }
                  loading={
                    collectionQuery.isPending && !collectionQuery.isPaused
                  }
                  onRetry={
                    collectionQuery.isError
                      ? () => void collectionQuery.refetch()
                      : undefined
                  }
                />
              </View>
              {viewCollection}
            </>
          )}
        </View>
      ) : (
        <ExplorerPlusPreview feature="collections" />
      )}
    </Animated.ScrollView>
  );
}

function ProfileShelf({
  label,
  width,
  children,
  footerAction,
}: {
  label: string;
  width: number;
  children: ReactNode[];
  footerAction?: ReactNode;
}) {
  const scroll = useRef<FlatList<ReactNode>>(null);
  const [page, setPage] = useState(0);
  const currentPage = Math.max(0, Math.min(page, children.length - 1));
  const onViewableItemsChanged = useCallback<
    NonNullable<FlatListProps<ReactNode>["onViewableItemsChanged"]>
  >(({ viewableItems }) => {
    const index = viewableItems[0]?.index;
    if (index != null) setPage(index);
  }, []);
  const pageControls = (
    <PageControls
      label={label}
      page={currentPage}
      count={children.length}
      onPage={(index) =>
        scroll.current?.scrollToOffset({ offset: width * index })
      }
    />
  );
  return (
    <View>
      <FlatList
        key={width}
        ref={scroll}
        data={children}
        keyExtractor={(child, index) =>
          isValidElement(child) && child.key != null
            ? String(child.key)
            : String(index)
        }
        renderItem={({ item }) => item}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        initialNumToRender={2}
        initialScrollIndex={currentPage}
        maxToRenderPerBatch={2}
        windowSize={3}
        horizontal
        pagingEnabled
        directionalLockEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={visibleProfilePage}
      />
      {footerAction ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            paddingTop: spacing.xs,
          }}
        >
          {pageControls}
          {footerAction}
        </View>
      ) : (
        pageControls
      )}
    </View>
  );
}

function profileCard(place: PlaceSummary): CollectionEntry {
  const photo = publicPhotos(place)[0];
  return {
    place_id: place.id,
    saved_at: null,
    visited_at: null,
    place: {
      id: place.id,
      title: place.title,
      area: place.place_areas[0]?.areas.name ?? "",
      category: place.place_categories[0]?.categories.name ?? "",
      image: photo?.source ?? null,
      vip: place.vip_content,
    },
  };
}
