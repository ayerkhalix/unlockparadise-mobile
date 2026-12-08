import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
} from "react";
import { BackHandler, Platform, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect, useIsFocused } from "expo-router";
import { focusManager, onlineManager } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import * as Location from "expo-location";
import { selectionAsync } from "expo-haptics";
import Animated, {
  FadeIn,
  ReduceMotion,
  useReducedMotion,
} from "react-native-reanimated";
import { Action } from "@/components/action";
import { BrandHeader } from "@/components/brand-header";
import { EditorialTitle } from "@/components/editorial-title";
import { RoundAction } from "@/components/round-action";
import { sheetStops } from "@/components/sheet-geometry";
import { SnapSheet } from "@/components/snap-sheet";
import { StatusPanel } from "@/components/status-panel";
import { DestinationFeed } from "@/features/places/destination-feed";
import {
  mapCatalogRetryInterval,
  useMapCatalog,
} from "@/features/places/queries";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import {
  LaunchInProgress,
  useMapSurfaceReady,
} from "@/lib/startup/map-surface";
import { brand, loadingMotion, radius, spacing, useAppTheme } from "@/theme";
import { categoriesForArea } from "@/lib/api/contracts";
import { CategoryCards, CategoryDock } from "./discovery-controls";
import { MapCanvas } from "./map-canvas";
import { discoveryAreaLabels, type MapProblem } from "./map-canvas.types";

const revealControls = FadeIn.duration(loadingMotion.contentFade).reduceMotion(
  ReduceMotion.System,
);
const isOnline = () => onlineManager.isOnline();
const isForeground = () => focusManager.isFocused();
const serverActive = () => true;

export function MapFoundation() {
  const { colors, typography } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const categoryScroll = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const focused = useIsFocused();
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
  const areas = useMemo(
    () =>
      (catalog.data?.areas ?? []).filter(({ slug }) =>
        Object.hasOwn(discoveryAreaLabels, slug),
      ),
    [catalog.data?.areas],
  );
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
  const categories = categoriesForArea(catalog.data, area).filter(
    ({ slug }) => (availability?.[slug] ?? 0) > 0,
  );
  const category = categories.find(({ slug }) => slug === chosenCategory)?.slug;
  const sheetTop = toolbarHeight + spacing.md;
  const collapsed = 124;
  const preferredSheetHeight = height * 0.84;
  const stops = sheetStops(height, sheetTop, collapsed, preferredSheetHeight);
  const initialSheetIndex = stops[0] === stops[1] ? 0 : 1;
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
      setSheetIndex(undefined);
      setLocationMessage("");
    },
    [area],
  );
  const closeArea = useCallback(() => {
    setArea("");
    setRevealedArea("");
    setCategory("");
  }, []);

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
        selectedArea={area}
        onSelectArea={chooseArea}
        onAreaReveal={setRevealedArea}
        onUnavailable={setMapProblem}
        onReady={finishMap}
        onSurfaceReady={markMapSurface}
        startup={{ online, catalogSettled: !catalog.isPending }}
        visible={focused}
        location={location}
        overlayTop={toolbarHeight}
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
                : { bottom: spacing.xxl + spacing.md }),
              gap: spacing.sm,
            }}
          >
            {!area && (
              <RoundAction
                icon="info"
                label="Tips"
                onPress={() => router.push("/feature-tips")}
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
            scrollAtMiddle
            slideIn
            label={selected.name}
            onChange={setSheetIndex}
            scrollKey={category}
            scrollRef={categoryScroll}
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
                    onSelect={(slug) =>
                      setCategory((current) => (current === slug ? "" : slug))
                    }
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
                      expected={availability?.[category]}
                      scroll={scroll}
                    />
                  )
                : undefined
            }
          >
            {category ? null : categories.length ? (
              <CategoryCards
                categories={categories}
                onSelect={setCategory}
                viewportHeight={Math.max(0, categoryViewport - spacing.md)}
                onScrollToGroup={(y) =>
                  categoryScroll.current?.scrollTo({
                    y,
                    animated: !reduceMotion,
                  })
                }
                discovery
              />
            ) : (
              <StatusPanel title="No destinations in this area yet" />
            )}
          </SnapSheet>
        </View>
      )}
    </View>
  );
}
