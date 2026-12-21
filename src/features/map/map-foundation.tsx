import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  BackHandler,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router, useFocusEffect, useIsFocused } from "expo-router";
import {
  focusManager,
  onlineManager,
  useQueryClient,
} from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import * as Location from "expo-location";
import { selectionAsync } from "expo-haptics";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { Action } from "@/components/action";
import { BrandHeader } from "@/components/brand-header";
import { EditorialTitle } from "@/components/editorial-title";
import { RoundAction } from "@/components/round-action";
import { sheetStops } from "@/components/sheet-geometry";
import { SnapSheet } from "@/components/snap-sheet";
import { StatusPanel } from "@/components/status-panel";
import { BrowseFilters } from "@/features/places/browse-filters";
import { DestinationFeed } from "@/features/places/destination-feed";
import {
  mapCatalogRetryInterval,
  travelTimePlacesOptions,
  useMapCatalog,
} from "@/features/places/queries";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import {
  LaunchInProgress,
  useMapSurfaceReady,
} from "@/lib/startup/map-surface";
import { brand, loadingMotion, radius, spacing, useAppTheme } from "@/theme";
import { publishedCategoriesForArea } from "@/lib/api/contracts";
import { useOnlineTask } from "@/lib/query/online-task";
import { useAccount } from "@/lib/query/provider";
import {
  defaultDiscoveryFilters,
  discoveryFilterCount,
  discoveryFiltersForCategory,
} from "@/lib/api/discovery-filters";
import { CategoryCards, CategoryDock } from "./discovery-controls";
import {
  categoryGrid,
  categoryPageSize,
  orderedCategories,
} from "./category-grid";
import { prepareCategoryPhotos } from "./category-preparation";
import { preparePlaceCovers } from "@/lib/media/warm-photos";
import { prepareMemberCovers } from "@/features/places/gallery-media";
import { MapCanvas } from "./map-canvas";
import { mapAttributionClearance, type MapProblem } from "./map-canvas.types";

const revealControls = FadeIn.duration(loadingMotion.contentFade).reduceMotion(
  ReduceMotion.System,
);
const isOnline = () => onlineManager.isOnline();
const isForeground = () => focusManager.isFocused();
const serverActive = () => true;

export function MapFoundation() {
  const { colors, typography } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const focused = useIsFocused();
  const client = useQueryClient();
  const { premium, verifiedOwner } = useAccount();
  const owner = premium ? verifiedOwner : undefined;
  const online = useSyncExternalStore(
    onlineManager.subscribe,
    isOnline,
    serverActive,
  );
  const foreground = useSyncExternalStore(
    focusManager.subscribe,
    isForeground,
    serverActive,
  );
  const markMapSurface = useMapSurfaceReady();
  const launching = useContext(LaunchInProgress);
  const { screenReader } = useAccessibilityPreferences();
  const catalog = useMapCatalog(true, focused && online && foreground);
  const [area, setArea] = useState("");
  const [revealedArea, setRevealedArea] = useState("");
  const [chosenCategory, setCategory] = useState("");
  const [filters, setFilters] = useState(defaultDiscoveryFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [height, setHeight] = useState(0);
  const [categoryViewport, setCategoryViewport] = useState(0);
  const [toolbarHeight, setToolbarHeight] = useState(120);
  const [sheetIndex, setSheetIndex] = useState<number>();
  const [mapProblem, setMapProblem] = useState<MapProblem>();
  const [mapReady, setMapReady] = useState(false);
  const [mapAttempt, setMapAttempt] = useState(0);
  const rendererReady = useRef(false);
  const wasOffline = useRef(false);
  const [location, setLocation] = useState<[number, number]>();
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const locationRequest = useRef(0);
  const releaseLocation = useRef<(() => void) | null>(null);
  const areas = catalog.data?.areas ?? [];
  const finishMap = useCallback(() => {
    rendererReady.current = true;
    setMapReady(true);
  }, []);
  const recoveringMap =
    !mapReady && (mapProblem?.kind === "tiles" || mapAttempt > 0);
  const failedCatalog = !catalog.data && catalog.isError;
  const recoveringCatalog =
    failedCatalog && mapCatalogRetryInterval(catalog.error) !== false;
  const waitingForConnection =
    !online && ((!mapReady && mapProblem?.kind !== "preview") || !catalog.data);
  const selected = areas.find((entry) => entry.slug === area);
  const sheetOpen = Boolean(
    selected &&
    (area === revealedArea || mapProblem || recoveringMap) &&
    height > 0,
  );
  const availability = catalog.data?.availability[area];
  const categories = useMemo(
    () => publishedCategoriesForArea(catalog.data, area),
    [area, catalog.data],
  );
  const category = categories.find(({ slug }) => slug === chosenCategory)?.slug;
  const sheetTop = toolbarHeight + spacing.md;
  const collapsed = 124;
  const standardSheetHeight = height * 0.84;
  const standardStops = sheetStops(
    height,
    sheetTop,
    collapsed,
    standardSheetHeight,
  );
  const headerHeight = 36 + 48 + spacing.md;
  const compactCategories =
    !category && categories.length > 0 && categories.length <= 4;
  const standardGrid = categoryGrid(
    width,
    fontScale,
    categoryPageSize,
    true,
    Math.max(0, height - standardStops[1] - headerHeight),
  );
  const rows = Math.ceil(categories.length / (fontScale >= 1.6 ? 1 : 2));
  const shortGridHeight =
    standardGrid.paddingTop +
    standardGrid.paddingBottom +
    rows * standardGrid.rowHeight +
    Math.max(0, rows - 1) * standardGrid.gap;
  const preferredSheetHeight = !categories.length
    ? Math.min(standardSheetHeight, headerHeight + 96 + 74 * fontScale)
    : compactCategories
      ? Math.min(standardSheetHeight, headerHeight + shortGridHeight)
      : standardSheetHeight;
  const stops = sheetStops(height, sheetTop, collapsed, preferredSheetHeight);
  const initialSheetIndex = stops[0] === stops[1] ? 0 : 1;
  // The handle and title occupy 36 and 48 points in the first sheet detent.
  const categoryHeight = Math.max(
    0,
    height - stops[initialSheetIndex] - headerHeight,
  );
  const prepareArea = useCallback(
    async (active: () => boolean) => {
      const first = orderedCategories(categories, true)[0];
      const count = first ? availability?.[first.slug] : undefined;
      if (first && count && count <= 100) {
        const cardWidth = Math.min(width, 600) - 2 * spacing.page;
        void client
          .fetchQuery(travelTimePlacesOptions(area, first.slug, count, owner))
          .then((places) =>
            owner
              ? prepareMemberCovers(client, owner, places, cardWidth, active)
              : preparePlaceCovers(places, cardWidth, active),
          )
          .catch(() => {});
      }
      await prepareCategoryPhotos(
        categories,
        { width, fontScale, viewportHeight: categoryHeight },
        true,
        active,
      );
    },
    [
      area,
      availability,
      categories,
      categoryHeight,
      client,
      fontScale,
      owner,
      width,
    ],
  );
  useOnlineTask(
    focused && !launching && !!area && !category && categories.length > 0,
    prepareArea,
  );
  const fallbackControls = Boolean(
    mapProblem ||
    recoveringMap ||
    waitingForConnection ||
    screenReader ||
    catalog.isPaused ||
    failedCatalog ||
    locationMessage,
  );

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      return;
    }
    if (!focused || !foreground || mapProblem?.kind !== "tiles") return;
    // Give the live SDK a moment to resume. Remount only after a failed attempt.
    const delay = wasOffline.current
      ? 1000
      : Math.min(30000, 1500 * 2 ** mapAttempt);
    const retry = setTimeout(() => {
      if (rendererReady.current || !isOnline() || !isForeground()) return;
      wasOffline.current = false;
      setMapProblem(undefined);
      setMapAttempt((attempt) => attempt + 1);
    }, delay);
    return () => clearTimeout(retry);
  }, [focused, foreground, mapAttempt, mapProblem?.kind, online]);

  const chooseArea = useCallback(
    (slug: string) => {
      if (slug !== area && Platform.OS !== "web") {
        void selectionAsync().catch(() => {});
      }
      setArea(slug);
      setRevealedArea((current) => (current === slug ? slug : ""));
      setCategory("");
      setFilters(defaultDiscoveryFilters);
      if (slug !== area) setCategoryViewport(0);
      setSheetIndex(undefined);
      setLocationMessage("");
    },
    [area],
  );
  const closeArea = useCallback(() => {
    setArea("");
    setRevealedArea("");
    setCategory("");
    setFiltersOpen(false);
  }, []);

  // A foreground refresh may remove a previously selected pin.
  if (area && catalog.data && !selected) {
    setArea("");
    setRevealedArea("");
    setCategory("");
    setFiltersOpen(false);
  }

  useEffect(() => {
    if (!focused || !area || Platform.OS !== "android") return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      closeArea();
      return true;
    });
    return () => listener.remove();
  }, [area, closeArea, focused]);
  useFocusEffect(
    useCallback(() => {
      return () => {
        locationRequest.current++;
        releaseLocation.current?.();
        releaseLocation.current = null;
        setLocating(false);
      };
    }, []),
  );

  async function locate() {
    if (locating) return;
    setLocating(true);
    setLocationMessage("");
    const request = ++locationRequest.current;
    let subscription: Location.LocationSubscription | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let settled = false;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (request !== locationRequest.current) return;
      if (permission.status !== "granted") {
        setLocationMessage(
          "Location access is off. Choose an area to keep exploring.",
        );
        return;
      }
      const point = await new Promise<Location.LocationObject>(
        (resolve, reject) => {
          releaseLocation.current = () => {
            settled = true;
            if (timer) clearTimeout(timer);
            subscription?.remove();
            reject(new Error("cancelled"));
          };
          timer = setTimeout(() => {
            settled = true;
            reject(new Error("timeout"));
          }, 10000);
          void Location.watchPositionAsync(
            { accuracy: Location.Accuracy.Balanced },
            (point) => {
              settled = true;
              resolve(point);
            },
          )
            .then((watch) => {
              subscription = watch;
              if (settled || request !== locationRequest.current)
                watch.remove();
            })
            .catch(reject);
        },
      );
      if (request === locationRequest.current)
        setLocation([point.coords.longitude, point.coords.latitude]);
    } catch {
      if (request === locationRequest.current)
        setLocationMessage(
          "Your location couldn’t be found. You can still choose an area.",
        );
    } finally {
      settled = true;
      if (timer) clearTimeout(timer);
      subscription?.remove();
      if (request === locationRequest.current) {
        releaseLocation.current = null;
        setLocating(false);
      }
    }
  }

  return (
    <View
      style={{ flex: 1, backgroundColor: brand.mapOcean }}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
    >
      {focused && <StatusBar style="light" />}
      <MapCanvas
        mapAttempt={mapAttempt}
        areas={areas}
        selectedArea={selected?.slug ?? ""}
        onSelectArea={chooseArea}
        onAreaReveal={setRevealedArea}
        onUnavailable={setMapProblem}
        onReady={finishMap}
        onSurfaceReady={markMapSurface}
        startup={{ online, catalogSettled: !catalog.isPending }}
        visible={focused}
        location={location}
        overlayBottom={
          sheetOpen ? height - stops[sheetIndex ?? initialSheetIndex] : 0
        }
      />
      <BrandHeader
        overPhoto
        onLayout={(event) => setToolbarHeight(event.nativeEvent.layout.height)}
      />
      {!sheetOpen &&
        (mapReady || mapProblem || recoveringMap || screenReader) && (
          <Animated.View
            entering={launching ? undefined : revealControls}
            style={{
              position: "absolute",
              right: spacing.md,
              ...(fallbackControls
                ? { top: toolbarHeight + spacing.sm }
                : {
                    bottom: spacing.sm + mapAttributionClearance,
                  }),
              gap: spacing.sm,
            }}
          >
            {!area && (
              <RoundAction
                icon="info"
                label="Tips"
                onPress={() =>
                  router.push({
                    pathname: "/feature-tips",
                    params: { topic: "map" },
                  })
                }
                style={{ backgroundColor: colors.surface }}
              />
            )}
            {area ? (
              <RoundAction
                icon="close"
                label="Return to Palawan"
                onPress={closeArea}
                style={{ backgroundColor: colors.surface }}
              />
            ) : Platform.OS !== "web" && mapReady ? (
              <RoundAction
                icon="location"
                label="My location"
                busy={locating}
                onPress={() => void locate()}
                style={{ backgroundColor: colors.surface }}
              />
            ) : null}
          </Animated.View>
        )}
      {!sheetOpen && fallbackControls && (
        <View
          style={{
            position: "absolute",
            bottom: spacing.xl,
            left: spacing.md,
            right: spacing.md,
            gap: spacing.sm,
            padding: spacing.md,
            backgroundColor: colors.surface,
            borderRadius: radius.card,
          }}
        >
          {!!locationMessage && (
            <Text
              accessibilityLiveRegion="polite"
              style={{ ...typography.caption, color: colors.text }}
            >
              {locationMessage}
            </Text>
          )}
          {waitingForConnection || catalog.isPaused ? (
            <StatusPanel
              inset={false}
              title="You’re offline"
              message="The map will reconnect automatically."
            />
          ) : null}
          {online && !catalog.isPaused && !catalog.data && (
            <StatusPanel
              inset={false}
              title={
                recoveringCatalog
                  ? "Reconnecting map areas"
                  : failedCatalog
                    ? "Couldn’t load map areas"
                    : "Loading map areas"
              }
              loading={catalog.isFetching}
            />
          )}
          {online && recoveringMap && catalog.data && (
            <StatusPanel
              inset={false}
              title="Reconnecting map"
              loading={!mapProblem}
            />
          )}
          {mapProblem?.kind === "preview" && catalog.data && (
            <Text style={{ ...typography.caption, color: colors.muted }}>
              {mapProblem.message}
            </Text>
          )}
          {catalog.data && (screenReader || mapProblem || recoveringMap) && (
            <>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: spacing.xs,
                }}
              >
                {areas.map((entry) => (
                  <Action
                    key={entry.slug}
                    label={entry.name}
                    variant="secondary"
                    onPress={() => {
                      chooseArea(entry.slug);
                      if (!mapReady) setRevealedArea(entry.slug);
                    }}
                  />
                ))}
              </View>
              <Action
                label="Browse Destinations"
                variant="quiet"
                onPress={() => router.navigate("/destinations")}
              />
            </>
          )}
        </View>
      )}
      {sheetOpen && selected && (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <SnapSheet
            key={area}
            height={height}
            top={sheetTop}
            collapsed={collapsed}
            middle={preferredSheetHeight}
            initial={initialSheetIndex}
            scroll={height < 460 || fontScale >= 1.6}
            scrollAtMiddle
            slideIn
            label={selected.name}
            onChange={setSheetIndex}
            onDismiss={closeArea}
            scrollKey={category}
            contentPaddingBottom={spacing.md}
            onScrollLayout={(event) =>
              setCategoryViewport(event.nativeEvent.layout.height)
            }
            header={
              <View
                style={{
                  borderBottomWidth: category ? StyleSheet.hairlineWidth : 0,
                  borderColor: colors.line,
                }}
              >
                <View
                  style={{
                    paddingHorizontal: spacing.page,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: spacing.sm,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <EditorialTitle size="title" accessibilityRole="header">
                      {selected.name}
                    </EditorialTitle>
                  </View>
                  {category && (
                    <RoundAction
                      icon="filters"
                      nativeTouch
                      label={
                        discoveryFilterCount(filters)
                          ? `Filters, ${discoveryFilterCount(filters)} applied`
                          : "Filters"
                      }
                      onPress={() => setFiltersOpen(true)}
                    />
                  )}
                  <RoundAction
                    icon="close"
                    nativeTouch
                    label={`Close ${selected.name}`}
                    onPress={closeArea}
                  />
                </View>
                {!!category && !!categories.length && (
                  <CategoryDock
                    compact
                    discovery
                    filters
                    categories={categories}
                    selected={category}
                    onSelect={(slug) => {
                      setFilters((current) =>
                        discoveryFiltersForCategory(current, slug),
                      );
                      setCategory(chosenCategory === slug ? "" : slug);
                    }}
                  />
                )}
              </View>
            }
            renderScroll={
              category
                ? (scroll) => (
                    <DestinationFeed
                      key={`${area}/${category}`}
                      area={area}
                      compact
                      category={category}
                      filters={filters}
                      expected={availability?.[category]}
                      scroll={scroll}
                    />
                  )
                : undefined
            }
          >
            {category ? null : categories.length ? (
              <CategoryCards
                key={area}
                categories={categories}
                coverArea={area}
                onSelect={(slug) => {
                  setFilters((current) =>
                    discoveryFiltersForCategory(current, slug),
                  );
                  setCategory(slug);
                }}
                viewportHeight={
                  compactCategories
                    ? shortGridHeight
                    : categoryViewport
                      ? Math.max(0, categoryViewport - spacing.md)
                      : categoryHeight
                }
                paged
                discovery
              />
            ) : (
              <View
                style={{
                  paddingHorizontal: spacing.page,
                  paddingVertical: spacing.md,
                  gap: spacing.lg,
                }}
              >
                <Text
                  accessibilityLiveRegion="polite"
                  style={{
                    ...typography.body,
                    color: colors.muted,
                    textAlign: "center",
                  }}
                >
                  We’re still exploring this area. New destinations will be
                  added soon.
                </Text>
                <Action label="Explore other areas" onPress={closeArea} />
              </View>
            )}
          </SnapSheet>
        </View>
      )}
      {filtersOpen && category && (
        <BrowseFilters
          category={category}
          filters={filters}
          onClose={() => setFiltersOpen(false)}
          onReset={() => setFilters(defaultDiscoveryFilters)}
          onApply={(next) => {
            setFilters(next);
            setFiltersOpen(false);
          }}
        />
      )}
    </View>
  );
}
