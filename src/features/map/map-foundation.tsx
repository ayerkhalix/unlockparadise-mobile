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
  Platform,
} from "react-native";
import { router, useFocusEffect, useIsFocused, usePathname } from "expo-router";
import { isRunningInExpoGo } from "expo";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import * as Network from "expo-network";
import { Action } from "@/components/action";
import { Icon } from "@/components/icon";
import { PublicPhoto } from "@/components/public-photo";
import { StatusPanel } from "@/components/status-panel";
import { EditorialTitle } from "@/components/editorial-title";
import { RoundAction } from "@/components/round-action";
import { AreaPicker, CategoryDock } from "./discovery-controls";
import { MapCanvas } from "./map-canvas";
import { PlaceCard } from "@/features/places/place-card";
import {
  publicPlaceKey,
  useMapCatalog,
  usePlaces,
} from "@/features/places/queries";
import {
  brand,
  floating,
  radius,
  spacing,
  typography,
  useAppTheme,
} from "@/theme";
import type { PublicPlace } from "@/lib/api/places";

export function MapFoundation() {
  const { colors, scheme } = useAppTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const previewOpen = usePathname().startsWith("/place-preview/");
  const catalog = useMapCatalog();
  const client = useQueryClient();
  const [area, setArea] = useState("");
  const [category, setCategory] = useState("");
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [listOnly, setListOnly] = useState(false);
  const [pickingArea, setPickingArea] = useState(false);
  const [dockHeight, setDockHeight] = useState(84);
  const [toolbarHeight, setToolbarHeight] = useState(164);
  const [editingSearch, setEditingSearch] = useState(false);
  const [keyboardTop, setKeyboardTop] = useState<number>();
  const [mapError, setMapError] = useState("");
  const [mapAttempt, setMapAttempt] = useState(0);
  const [location, setLocation] = useState<[number, number]>();
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const locationRequest = useRef(0);
  const openingPlace = useRef(false);
  const releaseLocation = useRef<(() => void) | null>(null);
  const searchInput = useRef<ComponentRef<typeof TextInput>>(null);
  const network = Network.useNetworkState();
  const selectedArea = catalog.data?.areas.find((item) => item.slug === area);
  const selectedCategory = catalog.data?.categories.find(
    (item) => item.slug === category,
  );
  const expected = area
    ? catalog.data?.availability[area]?.[category]
    : catalog.data?.categoryCounts?.[category];
  const places = usePlaces(area, category, search, expected);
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
  const compact = height < 600 || fontScale >= 1.5;
  const mapVisible = !listOnly && !compact;
  const searching = Platform.OS !== "web" && editingSearch && showResults;
  const categoryColumns = fontScale >= 1.5 ? 1 : 2;
  const interactiveMap =
    Platform.OS !== "web" &&
    !isRunningInExpoGo() &&
    Boolean(process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN?.startsWith("pk."));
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
      openingPlace.current = false;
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
  function openPlace(place: PublicPlace) {
    if (openingPlace.current) return;
    openingPlace.current = true;
    Keyboard.dismiss();
    client.setQueryData(publicPlaceKey(place.id), place);
    router.push({ pathname: "/place-preview/[id]", params: { id: place.id } });
  }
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
    ? Math.min(220, Math.max(158, width * 0.49))
    : width - 2 * spacing.page;
  const categoryWidth =
    (width - 2 * spacing.page - (categoryColumns - 1) * spacing.md) /
    categoryColumns;

  function selectCategory(slug: string) {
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
    <CategoryDock
      categories={categories}
      selected={category}
      onSelect={selectCategory}
      overMap={mapVisible}
    />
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
            {!loading && (
              <Text style={{ ...typography.caption, color: colors.muted }}>
                {results.length} {results.length === 1 ? "place" : "places"}{" "}
                loaded
              </Text>
            )}
          </View>
          {shelf ? (
            <RoundAction
              icon="chevron"
              label="Expand results"
              onPress={() => setListOnly(true)}
              style={{ backgroundColor: colors.raised }}
            />
          ) : !searching ? (
            <Action
              label="Clear filters"
              variant="quiet"
              onPress={clearFilters}
              style={{ paddingHorizontal: spacing.sm, flexShrink: 1 }}
            />
          ) : null}
        </View>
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
              width={searching ? width - 2 * spacing.page : cardWidth}
              layout={searching ? "row" : shelf ? "shelf" : "feature"}
              onPress={() => openPlace(item)}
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
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"Choose area, " + areaName}
      accessibilityState={{ expanded: pickingArea }}
      onPress={() => {
        Keyboard.dismiss();
        setPickingArea(!pickingArea);
      }}
      style={({ pressed }) => ({
        minHeight: 48,
        alignSelf: "flex-start",
        maxWidth: "100%",
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.pill,
        backgroundColor: mapVisible ? colors.glass : colors.raised,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Icon name="pin" color={colors.accent} size={17} />
      <Text style={{ ...typography.label, color: colors.text, flexShrink: 1 }}>
        {areaName}
      </Text>
      <Icon
        name={pickingArea ? "close" : "down"}
        size={17}
        color={colors.muted}
      />
    </Pressable>
  );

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
      <View
        pointerEvents="box-none"
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
        }}
      >
        <View
          style={{
            backgroundColor: mapVisible ? brand.mapChrome : colors.surface,
            flexDirection: "row",
            flexShrink: 1,
            alignItems: "center",
            gap: spacing.sm,
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.xs,
            borderRadius: radius.pill,
          }}
        >
          <Image
            source={
              mapVisible
                ? require("../../../assets/brand/palm-lock.svg")
                : require("../../../assets/brand/mark.png")
            }
            style={{ width: 28, height: 34 }}
          />
          <EditorialTitle
            size="card"
            color={mapVisible ? brand.mapText : colors.text}
            numberOfLines={1}
            style={{ flexShrink: 1 }}
          >
            Unlock Paradise
          </EditorialTitle>
        </View>
        <View style={{ flex: 1 }} />
        <RoundAction
          icon="person"
          label="Open profile"
          onPress={() => router.navigate("/profile")}
          raised={mapVisible}
        />
      </View>
      <View
        pointerEvents="box-none"
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}
      >
        <View
          style={[
            {
              flex: 1,
              minHeight: 50,
              flexDirection: "row",
              alignItems: "center",
              borderRadius: radius.pill,
              backgroundColor: colors.glass,
              paddingLeft: spacing.md,
              borderWidth: mapVisible ? 0 : 1,
              borderColor: colors.line,
            },
            mapVisible && floating,
          ]}
        >
          <Icon name="search" color={colors.muted} size={20} />
          <TextInput
            ref={searchInput}
            accessibilityLabel="Search destinations"
            placeholder={area ? "Search this area" : "Explore Palawan"}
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
              minHeight: 50,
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
              style={{ backgroundColor: "transparent" }}
            />
          )}
        </View>
        {!compact && (
          <RoundAction
            icon={mapVisible ? "list" : "map"}
            label={mapVisible ? "Show list" : "Show map"}
            raised={mapVisible}
            onPress={() => {
              Keyboard.dismiss();
              setListOnly(mapVisible);
              setPickingArea(false);
            }}
          />
        )}
      </View>
      <View
        pointerEvents="box-none"
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: spacing.sm,
        }}
      >
        <View style={{ flexShrink: 1 }}>{areaControl}</View>
        {mapVisible && interactiveMap && (
          <RoundAction
            icon="location"
            label="My location"
            onPress={() => void locate()}
            busy={locating}
            raised
          />
        )}
      </View>
      {!!notice && (
        <View
          accessibilityLiveRegion="polite"
          style={{
            backgroundColor: colors.glass,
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
          onSelectArea={chooseArea}
          onUnavailable={setMapError}
          location={location}
          visible={mapVisible}
          overlayTop={toolbarHeight}
          overlayBottom={
            previewOpen ? Math.max(dockHeight, height / 2) : dockHeight
          }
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
        <>
          <View
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              gap: spacing.sm,
              paddingBottom: spacing.sm,
            }}
            pointerEvents="box-none"
            onLayout={(event) => setDockHeight(event.nativeEvent.layout.height)}
          >
            {categories.length > 0 && (
              <View style={{ marginHorizontal: spacing.md }}>
                {categoryDock}
              </View>
            )}
            {(pickingArea || showResults || !catalog.data) && (
              <View
                style={[
                  {
                    marginHorizontal: spacing.sm,
                    backgroundColor: colors.surface,
                    borderRadius: radius.sheet,
                    overflow: "hidden",
                  },
                  floating,
                ]}
              >
                {pickingArea ? (
                  <View style={{ maxHeight: Math.min(310, height * 0.35) }}>
                    {catalog.data ? (
                      <AreaPicker
                        areas={catalog.data.areas}
                        selected={area}
                        onSelect={chooseArea}
                      />
                    ) : (
                      catalogStatus
                    )}
                  </View>
                ) : showResults ? (
                  renderResults()
                ) : (
                  catalogStatus
                )}
              </View>
            )}
          </View>
        </>
      ) : (
        <>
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
                {selectedArea ? "Explore " + areaName : "Where to next?"}
              </EditorialTitle>
              {hero && !area && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={"Find your paradise. Browse " + hero.name}
                  onPress={() => selectCategory(hero.slug)}
                  style={({ pressed }) => ({
                    borderRadius: radius.card,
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
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: 0,
                      padding: spacing.md,
                      backgroundColor: "rgba(8,28,42,0.86)",
                      flexDirection: "row",
                      alignItems: "center",
                      gap: spacing.sm,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <EditorialTitle size="title" color={brand.mapText}>
                        Find your paradise
                      </EditorialTitle>
                      <Text
                        style={{ ...typography.caption, color: brand.mapText }}
                      >
                        Explore the islands of Palawan
                      </Text>
                    </View>
                    <Icon name="arrow" color={brand.mapText} size={20} />
                  </View>
                </Pressable>
              )}
              {categories.length > 0 && categoryDock}
              {catalogStatus}
              {categories.length > 0 && (
                <View style={{ gap: spacing.md }}>
                  <EditorialTitle size="section" accessibilityRole="header">
                    Explore by category
                  </EditorialTitle>
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: spacing.md,
                    }}
                  >
                    {categories.map((item) => (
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
    </View>
  );
}
