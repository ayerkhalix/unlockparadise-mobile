import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  Keyboard,
  BackHandler,
  AppState,
  AccessibilityInfo,
  Platform,
  StyleSheet,
  type LayoutRectangle,
} from "react-native";
import { router, useFocusEffect, useIsFocused, usePathname } from "expo-router";
import { isRunningInExpoGo } from "expo";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import * as Network from "expo-network";
import { Action } from "@/components/action";
import { BrandHeader } from "@/components/brand-header";
import { SnapSheet, type SheetControl } from "@/components/snap-sheet";
import { Icon } from "@/components/icon";
import { PublicPhoto } from "@/components/public-photo";
import { StatusPanel } from "@/components/status-panel";
import { EditorialTitle } from "@/components/editorial-title";
import { RoundAction } from "@/components/round-action";
import { AreaPicker, CategoryDock } from "./discovery-controls";
import { MapCanvas } from "./map-canvas";
import { PlaceCard } from "@/features/places/place-card";
import {
  rememberPlaceSummary,
  useMapCatalog,
  usePlaces,
} from "@/features/places/queries";
import { brand, floating, radius, spacing, useAppTheme } from "@/theme";
import type { PlaceSummary } from "@/lib/api/places";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { nextTutorialStep } from "@/lib/tutorial/controller";
import { visibleTarget, type TipRect } from "@/lib/tutorial/placement";
import { mapGuide, mapTips, useMapTips, type MapTip } from "./map-guide";
import { MapTipCard } from "./map-tip-card";
import {
  useCollection,
  useCollectionAction,
} from "@/features/saved/collection-queries";
import { useAccount } from "@/lib/query/provider";

const supportsGlass =
  Platform.OS === "ios" &&
  isGlassEffectAPIAvailable() &&
  isLiquidGlassAvailable();

export function MapFoundation() {
  const { colors, scheme, typography } = useAppTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const previewOpen = usePathname().startsWith("/place-preview/");
  const catalog = useMapCatalog();
  const client = useQueryClient();
  const [area, setArea] = useState("");
  const [category, setCategory] = useState("beaches");
  const discoverySheet = useRef<SheetControl>(null);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [listOnly, setListOnly] = useState(false);
  const [pickingArea, setPickingArea] = useState(false);
  const [discoveryIndex, setDiscoveryIndex] = useState(1);
  const [toolbarHeight, setToolbarHeight] = useState(80);
  const [reduceTransparency, setReduceTransparency] = useState(true);
  const [editingSearch, setEditingSearch] = useState(false);
  const [keyboardTop, setKeyboardTop] = useState<number>();
  const [mapError, setMapError] = useState("");
  const [mapAttempt, setMapAttempt] = useState(0);
  const [location, setLocation] = useState<[number, number]>();
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const locationRequest = useRef(0);
  const releaseLocation = useRef<(() => void) | null>(null);
  const searchInput = useRef<ComponentRef<typeof TextInput>>(null);
  const mapRoot = useRef<ComponentRef<typeof View>>(null);
  const areaTarget = useRef<ComponentRef<typeof View>>(null);
  const categoriesTarget = useRef<ComponentRef<typeof View>>(null);
  const resultsTarget = useRef<ComponentRef<typeof View>>(null);
  const [mapLayout, setMapLayout] = useState<LayoutRectangle>();
  const mapHeight = mapLayout?.height ?? height;
  const dockHeight =
    discoveryIndex === 0
      ? mapHeight - toolbarHeight - spacing.sm
      : discoveryIndex === 1
        ? mapHeight * 0.53
        : 174;
  const [tipMarker, setTipMarker] = useState<TipRect>();
  const [tipAccepted, setTipAccepted] = useState(false);
  const guide = useMapTips();
  const { screenReader } = useAccessibilityPreferences();
  const network = Network.useNetworkState();
  const selectedArea = catalog.data?.areas.find((item) => item.slug === area);
  const selectedCategory = catalog.data?.categories.find(
    (item) => item.slug === category,
  );
  const expected = area
    ? catalog.data?.availability[area]?.[category]
    : catalog.data?.categoryCounts?.[category];
  const { premium, verifiedOwner } = useAccount();
  const discoveryOwner = premium ? verifiedOwner : undefined;
  const places = usePlaces(area, category, search, expected, discoveryOwner);
  const awaitingSearch = input.trim() !== search;
  const results = awaitingSearch
    ? []
    : [
        ...new Map(
          places.data?.pages
            .flatMap((page) => page.data)
            .map((place) => [place.id, place]) || [],
        ).values(),
      ];
  const showResults = Boolean(category || input.trim());
  const savedPlaces = useCollection("bucketlist", showResults && focused);
  const savedActions = useCollectionAction();
  const savedIds =
    premium && !savedPlaces.isError && savedPlaces.data
      ? new Set(savedPlaces.data.data.map((entry) => entry.place_id))
      : undefined;
  const compact = height < 600 || fontScale >= 1.5;
  const mapVisible = !listOnly && !compact;
  const showGlass = mapVisible && supportsGlass && !reduceTransparency;
  const searching = Platform.OS !== "web" && editingSearch && showResults;
  const categoryColumns = fontScale >= 1.5 ? 1 : 2;
  const interactiveMap =
    Platform.OS !== "web" &&
    !isRunningInExpoGo() &&
    Boolean(process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN?.startsWith("pk."));
  const tipsBlocked =
    !focused ||
    previewOpen ||
    editingSearch ||
    keyboardTop !== undefined ||
    locating ||
    !!locationMessage ||
    network.isConnected === false ||
    catalog.isError ||
    (showResults && places.isError) ||
    mapError.startsWith("Map tiles");
  const tipsReady = !tipsBlocked && !!catalog.data?.areas.length && guide.ready;
  const anchoredTips = tipsReady && !screenReader && mapVisible && !!mapLayout;
  const guideActive = !!guide.session && anchoredTips && !pickingArea;
  useEffect(() => {
    void mapTips.load();
  }, []);
  useEffect(() => {
    if (tipsBlocked || !mapVisible || screenReader) mapTips.pause();
  }, [mapVisible, screenReader, tipsBlocked]);
  useEffect(() => {
    if (!guide.replayRequested || !tipsReady) return;
    if (!mapVisible || screenReader) mapTips.cancelReplay();
    else if (anchoredTips) mapTips.start(true);
  }, [
    anchoredTips,
    guide.replayRequested,
    mapVisible,
    screenReader,
    tipsReady,
  ]);
  useFocusEffect(
    useCallback(
      () => () => {
        mapTips.pause();
        setTipMarker(undefined);
        setTipAccepted(false);
      },
      [],
    ),
  );
  useEffect(() => {
    if (!supportsGlass) return;
    let active = true;
    const subscription = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      (value) => {
        active = false;
        setReduceTransparency(value);
      },
    );
    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => {
        if (active) setReduceTransparency(value);
      })
      .catch(() => {});
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);
  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillChangeFrame" : "keyboardDidShow",
      (event) => {
        if (searchInput.current?.isFocused())
          setKeyboardTop(event.endCoordinates.screenY);
      },
    );
    const hide = Keyboard.addListener("keyboardDidHide", () => {
      searchInput.current?.blur();
      setKeyboardTop(undefined);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  useFocusEffect(
    useCallback(() => {
      return () => {
        locationRequest.current += 1;
        releaseLocation.current?.();
        releaseLocation.current = null;
        setLocating(false);
      };
    }, []),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") mapTips.pause();
      // Android can report background while its permission dialog is open.
      if (state === "background" && releaseLocation.current) {
        locationRequest.current += 1;
        releaseLocation.current();
        releaseLocation.current = null;
        setLocating(false);
      }
    });
    return () => subscription.remove();
  }, []);
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          if (pickingArea) {
            setPickingArea(false);
            return true;
          }
          if (category || input) {
            setCategory("");
            setInput("");
            setSearch("");
            return true;
          }
          if (area) {
            setArea("");
            return true;
          }
          if (listOnly && !compact) {
            setListOnly(false);
            return true;
          }
          return false;
        },
      );
      return () => subscription.remove();
    }, [area, category, compact, input, listOnly, pickingArea]),
  );
  const chooseArea = useCallback((slug: string) => {
    setArea(slug);
    setPickingArea(false);
    setCategory("");
    setInput("");
    setSearch("");
    setLocationMessage("");
    Keyboard.dismiss();
  }, []);
  const openPlace = useCallback(
    (place: PlaceSummary) => {
      Keyboard.dismiss();
      rememberPlaceSummary(client, place, discoveryOwner);
      router.navigate({
        pathname: "/place-preview/[id]",
        params: { id: place.id },
      });
    },
    [client, discoveryOwner],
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
  const categories =
    catalog.data?.categories.filter(
      (item) =>
        !area || (catalog.data?.availability[area]?.[item.slug] ?? 0) > 0,
    ) ?? [];
  const hero =
    categories.find((item) => item.slug === "islands") ?? categories[0];
  const areaName = selectedArea?.name ?? "All Palawan";
  const resultsTitle = input.trim()
    ? selectedCategory
      ? "Search in " + selectedCategory.name.toLowerCase()
      : "Search results"
    : selectedCategory
      ? selectedCategory.name +
        (selectedArea ? " in " + selectedArea.name.replace(/ City$/, "") : "")
      : "Search results";
  const notice =
    network.isConnected === false
      ? "You’re offline. Loaded places are still available."
      : locationMessage || (mapVisible ? mapError : "");
  const cardWidth = mapVisible
    ? Math.min(216, Math.max(142, width * 0.44))
    : width - 2 * spacing.page;
  const categoryWidth =
    (width - 2 * spacing.page - (categoryColumns - 1) * spacing.md) /
    categoryColumns;

  const availableTips = new Set<MapTip>();
  if (guideActive) {
    availableTips.add("area");
    if (categories.length) availableTips.add("categories");
    if (showResults && !searching && results.length)
      availableTips.add("results");
    if (
      interactiveMap &&
      tipMarker &&
      mapLayout &&
      visibleTarget(tipMarker, {
        x: spacing.md,
        y: toolbarHeight + spacing.sm,
        width: mapLayout.width - 2 * spacing.md,
        height: mapLayout.height - toolbarHeight - dockHeight - spacing.sm,
      })
    )
      availableTips.add("marker");
  }
  const activeTip = guideActive
    ? nextTutorialStep(mapGuide, guide.session?.seen ?? [], availableTips)
    : undefined;
  const observeMarker =
    guideActive &&
    interactiveMap &&
    !mapError &&
    !guide.session?.seen.includes("marker");
  function acknowledge(key: MapTip) {
    if (activeTip?.key === key) mapTips.acknowledge(key);
  }
  function openTips() {
    setTipAccepted(true);
    const unseenControl =
      !guide.progress.seen.includes("area") ||
      (categories.length > 0 && !guide.progress.seen.includes("categories")) ||
      (showResults &&
        results.length > 0 &&
        !guide.progress.seen.includes("results")) ||
      (interactiveMap && !mapError && !guide.progress.seen.includes("marker"));
    if (
      !anchoredTips ||
      !unseenControl ||
      !mapLayout ||
      mapLayout.height - dockHeight - toolbarHeight < 160
    ) {
      router.push("/feature-tips");
    } else mapTips.start();
  }

  function selectCategory(slug: string) {
    acknowledge("categories");
    setCategory(category === slug ? "" : slug);
    setPickingArea(false);
    Keyboard.dismiss();
  }

  function clearFilters() {
    setCategory("");
    setInput("");
    setSearch("");
    Keyboard.dismiss();
  }

  const categoryDock = (
    <View ref={categoriesTarget} collapsable={false}>
      <CategoryDock
        categories={categories}
        selected={category}
        onSelect={selectCategory}
      />
    </View>
  );

  function renderResults() {
    const shelf = mapVisible && !searching;
    const loading = awaitingSearch || places.isFetching;
    const emptyTitle =
      awaitingSearch || places.isPending
        ? places.isPaused
          ? "Connect to find places"
          : "Finding places…"
        : places.isError
          ? "Places couldn’t load"
          : places.hasNextPage
            ? "No places on this page"
            : "No places found";
    const paging = places.hasNextPage && !awaitingSearch;
    return (
      <>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
            paddingHorizontal: spacing.page,
            paddingTop: searching ? spacing.xs : spacing.md,
            paddingBottom: spacing.sm,
          }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <EditorialTitle
              accessibilityRole="header"
              size="section"
              numberOfLines={shelf ? 1 : undefined}
            >
              {resultsTitle}
            </EditorialTitle>
            {!shelf && !loading && results.length > 0 && (
              <Text style={{ ...typography.caption, color: colors.muted }}>
                {results.length} {results.length === 1 ? "place" : "places"}{" "}
                loaded
              </Text>
            )}
          </View>
          {shelf ? (
            <View ref={resultsTarget} collapsable={false}>
              <RoundAction
                icon="chevron"
                label="Expand results"
                onPress={() => {
                  acknowledge("results");
                  setListOnly(true);
                }}
                color={colors.accent}
              />
            </View>
          ) : !searching ? (
            <Action
              label="Clear filters"
              variant="quiet"
              onPress={clearFilters}
              style={{ paddingHorizontal: spacing.sm, flexShrink: 1 }}
            />
          ) : null}
        </View>
        {premium && !!savedActions.error && (
          <Text
            accessibilityRole="alert"
            style={{
              ...typography.caption,
              padding: spacing.md,
              color: colors.danger,
            }}
          >
            {savedActions.error}
          </Text>
        )}
        <FlatList
          key={area + ":" + category + ":" + search + ":" + shelf}
          horizontal={shelf}
          data={results}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={searching ? "none" : "on-drag"}
          initialNumToRender={shelf ? 4 : 6}
          windowSize={5}
          contentInsetAdjustmentBehavior="never"
          showsHorizontalScrollIndicator={false}
          style={shelf ? { flexGrow: 0 } : { flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: spacing.page,
            paddingBottom: spacing.md,
            gap: spacing.md,
          }}
          renderItem={({ item }) => (
            <PlaceCard
              place={item}
              locked={item.vip_content && !premium}
              width={searching ? width - 2 * spacing.page : cardWidth}
              layout={searching ? "row" : shelf ? "shelf" : "feature"}
              onPress={() => openPlace(item)}
              action={
                savedIds ? (
                  <RoundAction
                    label={
                      savedIds.has(item.id)
                        ? "Remove from Bucketlist"
                        : "Add to Bucketlist"
                    }
                    icon={savedIds.has(item.id) ? "savedFilled" : "saved"}
                    color={savedIds.has(item.id) ? colors.accent : colors.muted}
                    busy={savedActions.busy === item.id}
                    style={{ backgroundColor: colors.surface }}
                    onPress={() =>
                      void savedActions.change(item.id, [
                        savedIds.has(item.id) ? "unsave" : "save",
                      ])
                    }
                  />
                ) : undefined
              }
            />
          )}
          ListEmptyComponent={
            <View
              style={shelf ? { width: width - 2 * spacing.page } : undefined}
            >
              <StatusPanel
                title={emptyTitle}
                loading={loading}
                message={
                  places.isError
                    ? "Check your connection and try again."
                    : loading
                      ? undefined
                      : paging
                        ? "Load another page to keep exploring."
                        : "Try a different search or category."
                }
                onRetry={
                  places.isError ? () => void places.refetch() : undefined
                }
              />
            </View>
          }
          ListFooterComponent={
            paging || (places.isError && results.length > 0) ? (
              <View
                style={{
                  gap: spacing.sm,
                  justifyContent: "center",
                  paddingVertical: spacing.sm,
                  width: shelf ? 156 : undefined,
                }}
              >
                {places.isError && results.length > 0 && (
                  <Action
                    label="Retry results"
                    variant="secondary"
                    onPress={() => void places.refetch()}
                  />
                )}
                {paging && (
                  <Action
                    label="Load more"
                    variant="secondary"
                    busy={places.isFetching}
                    onPress={() => void places.fetchNextPage()}
                  />
                )}
              </View>
            ) : undefined
          }
        />
      </>
    );
  }

  const areaControl = (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <View ref={areaTarget} collapsable={false} style={{ flex: 1 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Choose area, " + areaName}
          accessibilityState={{ expanded: pickingArea }}
          onPress={() => {
            acknowledge("area");
            Keyboard.dismiss();
            setPickingArea(!pickingArea);
          }}
          style={({ pressed }) => ({
            minHeight: 48,
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
            paddingHorizontal: spacing.page,
            paddingVertical: spacing.sm,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Icon name="pin" color={colors.accent} size={17} />
          <Text
            style={{
              ...typography.bodyEmphasis,
              color: colors.text,
              flex: 1,
            }}
          >
            {areaName}
          </Text>
          <Icon
            name={pickingArea ? "close" : "down"}
            size={15}
            color={colors.muted}
          />
        </Pressable>
      </View>
      {tipsReady &&
        !pickingArea &&
        !tipAccepted &&
        !guide.session &&
        guide.progress.state === "in-progress" && (
          <Action
            label="Map tips"
            variant="quiet"
            onPress={openTips}
            style={{ paddingHorizontal: spacing.md }}
          />
        )}
      {guideActive && !activeTip && (
        <Action
          label="End tips"
          variant="quiet"
          onPress={mapTips.pause}
          style={{ paddingHorizontal: spacing.md }}
        />
      )}
    </View>
  );

  const chrome = showGlass ? (
    <GlassView
      pointerEvents="none"
      colorScheme={scheme}
      style={[StyleSheet.absoluteFill, { borderRadius: radius.pill }]}
    />
  ) : null;
  const chromeStyle = {
    borderRadius: radius.pill,
    backgroundColor: showGlass ? "transparent" : colors.surface,
  } as const;

  const toolbar = (
    <View
      pointerEvents="box-none"
      onLayout={(event) => setToolbarHeight(event.nativeEvent.layout.height)}
      style={{
        paddingTop: insets.top + spacing.sm,
        paddingHorizontal: spacing.page,
        paddingBottom: spacing.sm,
        gap: spacing.sm,
      }}
    >
      {mapVisible && !editingSearch && (
        <BrandHeader
          inverted
          actions={
            <RoundAction
              label="Open Profile"
              icon="person"
              color="#ffffff"
              onPress={() => router.navigate("/profile")}
            />
          }
        />
      )}
      <View
        pointerEvents="box-none"
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}
      >
        <View
          style={[
            chromeStyle,
            {
              flex: 1,
              minHeight: 48,
              flexDirection: "row",
              alignItems: "center",
              paddingLeft: spacing.md,
              borderWidth: mapVisible ? 0 : StyleSheet.hairlineWidth,
              borderColor: colors.line,
            },
            mapVisible && !showGlass && floating,
          ]}
        >
          {chrome}
          <Icon name="search" color={colors.muted} size={18} />
          <TextInput
            ref={searchInput}
            accessibilityLabel="Search destinations"
            placeholder={area ? "Search this area" : "Search Palawan"}
            placeholderTextColor={colors.muted}
            value={input}
            maxLength={200}
            returnKeyType="search"
            onFocus={() => {
              setPickingArea(false);
              setEditingSearch(true);
            }}
            onBlur={() => setEditingSearch(false)}
            onChangeText={(value) => {
              setInput(value);
              if (!value.trim()) setSearch("");
            }}
            onSubmitEditing={() => {
              setSearch(input.trim());
              Keyboard.dismiss();
            }}
            style={{
              ...typography.body,
              flex: 1,
              minHeight: 48,
              color: colors.text,
              paddingHorizontal: spacing.sm,
            }}
          />
          {!!input && (
            <RoundAction
              icon="close"
              label="Clear search"
              onPress={() => {
                setInput("");
                setSearch("");
              }}
            />
          )}
        </View>
        {!compact && (
          <View
            style={[
              chromeStyle,
              { flexDirection: "row", alignItems: "center" },
              mapVisible && !showGlass && floating,
            ]}
          >
            {chrome}
            <RoundAction
              icon={mapVisible ? "list" : "map"}
              label={mapVisible ? "Show list" : "Show map"}
              onPress={() => {
                Keyboard.dismiss();
                setListOnly(mapVisible);
                setPickingArea(false);
              }}
            />
            {mapVisible && interactiveMap && (
              <>
                <View
                  style={{
                    height: 20,
                    width: StyleSheet.hairlineWidth,
                    backgroundColor: colors.line,
                  }}
                />
                <RoundAction
                  icon="location"
                  label="My location"
                  onPress={() => void locate()}
                  busy={locating}
                />
              </>
            )}
          </View>
        )}
      </View>
      {!!notice && (
        <View
          accessibilityLiveRegion="polite"
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.control,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            gap: spacing.xs,
          }}
        >
          <Text style={{ ...typography.caption, color: colors.muted }}>
            {notice}
          </Text>
          {mapVisible &&
            mapError.startsWith("Map tiles") &&
            network.isConnected !== false && (
              <Action
                label="Retry map"
                variant="quiet"
                onPress={() => {
                  setMapError("");
                  setMapAttempt((value) => value + 1);
                }}
              />
            )}
        </View>
      )}
    </View>
  );

  const catalogStatus = !catalog.data && (
    <StatusPanel
      title={
        catalog.isError
          ? "Areas couldn’t load"
          : catalog.isPaused
            ? "Connect to explore"
            : "Loading Palawan…"
      }
      loading={catalog.isFetching}
      onRetry={catalog.isError ? () => void catalog.refetch() : undefined}
    />
  );

  return (
    <View
      ref={mapRoot}
      collapsable={false}
      onLayout={(event) => setMapLayout(event.nativeEvent.layout)}
      style={{
        flex: 1,
        backgroundColor: mapVisible ? brand.mapWater : colors.background,
      }}
    >
      {(focused || previewOpen) && (
        <StatusBar style={mapVisible || scheme === "dark" ? "light" : "dark"} />
      )}
      <View
        pointerEvents={mapVisible && !searching ? "auto" : "none"}
        importantForAccessibility={
          mapVisible && !searching ? "auto" : "no-hide-descendants"
        }
        accessibilityElementsHidden={!mapVisible || searching}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: mapVisible ? 1 : 0,
        }}
      >
        <MapCanvas
          key={mapAttempt}
          areas={catalog.data?.areas ?? []}
          selectedArea={area}
          onSelectArea={(slug) => {
            acknowledge("marker");
            chooseArea(slug);
          }}
          onUnavailable={setMapError}
          location={location}
          visible={mapVisible}
          overlayTop={toolbarHeight}
          overlayBottom={
            previewOpen ? Math.max(dockHeight, height * 0.41) : dockHeight
          }
          onTipMarker={observeMarker ? setTipMarker : undefined}
        />
      </View>
      {toolbar}
      {searching ? (
        <View
          style={{
            flex: 1,
            maxHeight: Math.max(
              0,
              (keyboardTop ?? height * 0.58) - toolbarHeight - spacing.sm,
            ),
            backgroundColor: colors.background,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
          }}
        >
          {renderResults()}
        </View>
      ) : mapVisible ? (
        <View
          pointerEvents={previewOpen ? "none" : "box-none"}
          accessibilityElementsHidden={previewOpen}
          importantForAccessibility={
            previewOpen ? "no-hide-descendants" : "auto"
          }
          style={[StyleSheet.absoluteFill, { opacity: previewOpen ? 0 : 1 }]}
        >
          <SnapSheet
            ref={discoverySheet}
            height={mapHeight}
            top={toolbarHeight + spacing.sm}
            collapsed={174}
            middle={mapHeight * 0.53}
            initial={discoveryIndex}
            label="Discovery sheet"
            scroll={false}
            onChange={setDiscoveryIndex}
            header={
              <View>
                <View
                  style={{
                    paddingHorizontal: spacing.page,
                    paddingBottom: spacing.sm,
                  }}
                >
                  <EditorialTitle size="title" accessibilityRole="header">
                    Explore Palawan
                  </EditorialTitle>
                </View>
                {areaControl}
              </View>
            }
          >
            {pickingArea ? (
              catalog.data ? (
                <AreaPicker
                  areas={catalog.data.areas}
                  selected={area}
                  onSelect={chooseArea}
                />
              ) : (
                catalogStatus
              )
            ) : (
              <>
                {categories.length > 0 && categoryDock}
                {showResults ? (
                  renderResults()
                ) : (
                  <ScrollView
                    contentContainerStyle={{
                      padding: spacing.page,
                      gap: spacing.md,
                    }}
                  >
                    {catalogStatus}
                    {categories.map((item) => (
                      <Pressable
                        key={item.slug}
                        accessibilityRole="button"
                        accessibilityLabel={"Browse " + item.name}
                        onPress={() => selectCategory(item.slug)}
                        style={({ pressed }) => ({
                          opacity: pressed ? 0.8 : 1,
                          borderRadius: radius.card,
                          overflow: "hidden",
                        })}
                      >
                        <PublicPhoto
                          source={item.image}
                          sourceAspectRatio={item.imageAspectRatio}
                          label={item.name}
                          width={width - 2 * spacing.page}
                          aspectRatio={2.4}
                        />
                        <EditorialTitle
                          size="card"
                          style={{ paddingVertical: spacing.sm }}
                        >
                          {item.name}
                        </EditorialTitle>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}
              </>
            )}
          </SnapSheet>
        </View>
      ) : (
        <>
          {areaControl}
          {pickingArea ? (
            catalog.data ? (
              <AreaPicker
                areas={catalog.data.areas}
                selected={area}
                onSelect={chooseArea}
              />
            ) : (
              catalogStatus
            )
          ) : showResults ? (
            <>
              {categories.length > 0 && (
                <View style={{ marginHorizontal: spacing.md }}>
                  {categoryDock}
                </View>
              )}
              {renderResults()}
            </>
          ) : (
            <ScrollView
              contentInsetAdjustmentBehavior="never"
              keyboardShouldPersistTaps="handled"
              style={{ flex: 1 }}
              contentContainerStyle={{
                padding: spacing.page,
                paddingTop: spacing.md,
                paddingBottom: spacing.xl + insets.bottom,
                gap: spacing.lg,
              }}
            >
              <EditorialTitle size="display" accessibilityRole="header">
                {selectedArea ? areaName : "Explore Palawan"}
              </EditorialTitle>
              {hero && !area && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={"Browse " + hero.name}
                  onPress={() => selectCategory(hero.slug)}
                  style={({ pressed }) => ({
                    borderRadius: radius.card,
                    backgroundColor: colors.surface,
                    overflow: "hidden",
                    opacity: pressed ? 0.84 : 1,
                  })}
                >
                  <PublicPhoto
                    source={hero.image}
                    sourceAspectRatio={hero.imageAspectRatio}
                    label={hero.name + " in Palawan"}
                    width={width - 2 * spacing.page}
                    aspectRatio={1.75}
                  />
                  <View
                    style={{
                      padding: spacing.md,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: spacing.sm,
                    }}
                  >
                    <EditorialTitle size="section" style={{ flex: 1 }}>
                      {hero.name}
                    </EditorialTitle>
                    <Icon name="chevron" color={colors.muted} size={18} />
                  </View>
                </Pressable>
              )}
              {catalogStatus}
              {categories.length > 0 && (
                <View style={{ gap: spacing.md }}>
                  <EditorialTitle size="section" accessibilityRole="header">
                    More to explore
                  </EditorialTitle>
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: spacing.md,
                    }}
                  >
                    {categories
                      .filter((item) => area || item.slug !== hero?.slug)
                      .map((item) => (
                        <Pressable
                          key={item.slug}
                          accessibilityRole="button"
                          accessibilityLabel={"Browse " + item.name}
                          onPress={() => selectCategory(item.slug)}
                          style={({ pressed }) => ({
                            width: categoryWidth,
                            backgroundColor: colors.surface,
                            borderRadius: radius.card,
                            overflow: "hidden",
                            opacity: pressed ? 0.78 : 1,
                          })}
                        >
                          <PublicPhoto
                            source={item.image}
                            sourceAspectRatio={item.imageAspectRatio}
                            label={item.name}
                            width={categoryWidth}
                            aspectRatio={1.6}
                          />
                          <View style={{ padding: spacing.md }}>
                            <EditorialTitle size="card">
                              {item.name}
                            </EditorialTitle>
                          </View>
                        </Pressable>
                      ))}
                  </View>
                </View>
              )}
            </ScrollView>
          )}
        </>
      )}
      {activeTip && mapLayout && (
        <MapTipCard
          key={activeTip.key}
          step={activeTip}
          root={mapRoot}
          anchor={
            activeTip.key === "area"
              ? areaTarget
              : activeTip.key === "categories"
                ? categoriesTarget
                : activeTip.key === "results"
                  ? resultsTarget
                  : undefined
          }
          marker={activeTip.key === "marker" ? tipMarker : undefined}
          layout={mapLayout}
          toolbar={toolbarHeight}
          dock={dockHeight}
        />
      )}
    </View>
  );
}
