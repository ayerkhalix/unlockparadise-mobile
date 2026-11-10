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
import { router, useFocusEffect } from "expo-router";
import { isRunningInExpoGo } from "expo";
import { useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import * as Network from "expo-network";
import { Action } from "@/components/action";
import { Icon } from "@/components/icon";
import { PublicPhoto } from "@/components/public-photo";
import { StatusPanel } from "@/components/status-panel";
import { MapCanvas } from "./map-canvas";
import { PlaceCard } from "@/features/places/place-card";
import {
  publicPlaceKey,
  useMapCatalog,
  usePlaces,
} from "@/features/places/queries";
import { radius, spacing, typography, useAppTheme } from "@/theme";
import type { PublicPlace } from "@/lib/api/places";

export function MapFoundation() {
  const { colors } = useAppTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const catalog = useMapCatalog();
  const client = useQueryClient();
  const [area, setArea] = useState("");
  const [category, setCategory] = useState("");
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [listOnly, setListOnly] = useState(false);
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
  const expected = catalog.data?.availability[area]?.[category];
  const places = usePlaces(area, category, search, expected);
  const results = [
    ...new Map(
      places.data?.pages
        .flatMap((page) => page.data)
        .map((place) => [place.id, place]) || [],
    ).values(),
  ];
  const showResults = Boolean(category || search.trim());
  const compact = height < 600 || fontScale >= 1.5;
  const mapVisible = !listOnly && !compact;
  const categoryColumns = fontScale >= 1.5 ? 1 : 2;
  const categoryWidth =
    (width - 2 * spacing.page - (categoryColumns - 1) * spacing.md) /
    categoryColumns;
  const interactiveMap =
    Platform.OS !== "web" &&
    !isRunningInExpoGo() &&
    Boolean(process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN?.startsWith("pk."));
  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);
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
          return false;
        },
      );
      return () => subscription.remove();
    }, [area, category, input]),
  );
  const chooseArea = useCallback((slug: string) => {
    setArea(slug);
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
      (item) => (catalog.data?.availability[area]?.[item.slug] || 0) > 0,
    ) || [];
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          paddingHorizontal: spacing.page,
          paddingBottom: spacing.md,
          gap: spacing.sm,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
          }}
        >
          <View
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: colors.raised,
              borderRadius: radius.control,
              paddingLeft: spacing.md,
            }}
          >
            <Icon name="search" color={colors.muted} size={20} />
            <TextInput
              ref={searchInput}
              accessibilityLabel="Search destinations in the selected area"
              placeholder={
                area ? "Search this area" : "Choose an area to search"
              }
              placeholderTextColor={colors.muted}
              value={input}
              editable={Boolean(area)}
              maxLength={200}
              returnKeyType="search"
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => {
                  setInput("");
                  setSearch("");
                  searchInput.current?.focus();
                }}
                style={({ pressed }) => ({
                  minHeight: 48,
                  width: 48,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Icon name="close" size={20} />
              </Pressable>
            )}
          </View>
          {!compact && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={listOnly ? "Show map" : "Show list"}
              onPress={() => setListOnly(!listOnly)}
              style={({ pressed }) => ({
                width: 48,
                height: 48,
                borderRadius: radius.control,
                backgroundColor: colors.surface,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Icon name={listOnly ? "map" : "list"} />
            </Pressable>
          )}
        </View>
        <ScrollView
          horizontal
          contentContainerStyle={{ gap: spacing.sm }}
          keyboardShouldPersistTaps="handled"
        >
          {catalog.data?.areas.map((item) => (
            <Pressable
              key={item.slug}
              accessibilityRole="button"
              accessibilityState={{ selected: area === item.slug }}
              onPress={() => chooseArea(item.slug)}
              style={({ pressed }) => ({
                minHeight: 48,
                paddingHorizontal: spacing.md,
                justifyContent: "center",
                borderRadius: radius.control,
                backgroundColor:
                  area === item.slug ? colors.accent : colors.surface,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text
                style={{
                  ...typography.label,
                  color: area === item.slug ? colors.onAccent : colors.text,
                }}
              >
                {item.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <View
        style={{
          height: !mapVisible
            ? 0
            : showResults
              ? Math.min(height * 0.18, 180)
              : area
                ? Math.min(height * 0.29, 290)
                : Math.min(height * 0.38, 380),
          overflow: "hidden",
        }}
        pointerEvents={mapVisible ? "auto" : "none"}
        accessibilityElementsHidden={!mapVisible}
        importantForAccessibility={mapVisible ? "auto" : "no-hide-descendants"}
      >
        <MapCanvas
          key={mapAttempt}
          areas={catalog.data?.areas || []}
          selectedArea={area}
          onSelectArea={chooseArea}
          onUnavailable={setMapError}
          location={location}
        />
        {interactiveMap && (
          <View
            style={{ position: "absolute", top: spacing.sm, right: spacing.md }}
          >
            <Action
              label="My location"
              variant="secondary"
              onPress={() => void locate()}
              busy={locating}
            />
          </View>
        )}
      </View>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.surface,
          borderTopLeftRadius: radius.card,
          borderTopRightRadius: radius.card,
        }}
      >
        {network.isConnected === false && (
          <Text
            accessibilityLiveRegion="polite"
            style={{
              ...typography.caption,
              color: colors.gold,
              paddingHorizontal: spacing.page,
              paddingTop: spacing.sm,
            }}
          >
            You’re offline. Previously loaded places are still available.
          </Text>
        )}
        {!!locationMessage && (
          <Text
            accessibilityLiveRegion="polite"
            style={{
              ...typography.caption,
              color: colors.muted,
              paddingHorizontal: spacing.page,
              paddingTop: spacing.sm,
            }}
          >
            {locationMessage}
          </Text>
        )}
        <View
          style={{
            padding: spacing.page,
            paddingBottom: spacing.md,
            gap: spacing.xs,
          }}
        >
          <View
            style={{
              flexDirection: compact ? "column" : "row",
              alignItems: compact ? "flex-start" : "center",
              gap: spacing.sm,
            }}
          >
            <Text
              accessibilityRole="header"
              style={{
                ...typography.section,
                color: colors.text,
                flexShrink: 1,
                flexGrow: compact ? 0 : 1,
              }}
            >
              {showResults
                ? selectedCategory?.name || "Search results"
                : selectedArea?.name || "Where will you go?"}
            </Text>
            {showResults && (
              <Action
                label="Categories"
                variant="quiet"
                onPress={() => {
                  setCategory("");
                  setInput("");
                  setSearch("");
                }}
              />
            )}
          </View>
          <Text style={{ ...typography.caption, color: colors.muted }}>
            {showResults
              ? `${selectedArea?.name || "Palawan"} · ${results.length} ${results.length === 1 ? "place" : "places"} loaded`
              : selectedArea
                ? "Find your kind of Palawan."
                : mapVisible && interactiveMap
                  ? "Choose an area on the map or from the list above."
                  : "Choose an area to see its categories."}
          </Text>
          {!!mapError && mapVisible && (
            <Text
              accessibilityLiveRegion="polite"
              style={{ ...typography.caption, color: colors.muted }}
            >
              {mapError}
            </Text>
          )}
          {mapVisible && mapError.startsWith("Map tiles") && (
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
        {!catalog.data ? (
          <ScrollView>
            <StatusPanel
              title={
                catalog.isError
                  ? "Areas couldn’t load"
                  : catalog.isPaused
                    ? "Connect to explore"
                    : "Loading Palawan…"
              }
              loading={catalog.isFetching}
              onRetry={
                catalog.isError ? () => void catalog.refetch() : undefined
              }
              message="Areas and categories come from Unlock Paradise’s live guide."
            />
          </ScrollView>
        ) : !area ? (
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: spacing.page,
              paddingBottom: spacing.page,
            }}
          >
            {catalog.data.areas.map((item) => (
              <Pressable
                key={item.slug}
                accessibilityRole="button"
                onPress={() => chooseArea(item.slug)}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.md,
                  paddingVertical: spacing.page,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.line,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <Text
                    style={{
                      ...typography.body,
                      fontWeight: "600",
                      color: colors.text,
                    }}
                  >
                    {item.name}
                  </Text>
                  <Text style={{ ...typography.caption, color: colors.muted }}>
                    {
                      Object.keys(catalog.data!.availability[item.slug] || {})
                        .length
                    }{" "}
                    categories to explore
                  </Text>
                </View>
                <Icon name="chevron" color={colors.accent} />
              </Pressable>
            ))}
          </ScrollView>
        ) : !showResults ? (
          <FlatList
            key={`categories-${area}-${categoryColumns}`}
            data={categories}
            numColumns={categoryColumns}
            keyExtractor={(item) => item.slug}
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={{
              paddingHorizontal: spacing.page,
              paddingBottom: spacing.page,
              gap: spacing.md,
            }}
            columnWrapperStyle={
              categoryColumns > 1 ? { gap: spacing.md } : undefined
            }
            ListEmptyComponent={
              <StatusPanel
                title="No categories yet"
                message="Choose another area to keep exploring."
              />
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${catalog.data!.availability[area]?.[item.slug] || 0} destinations`}
                onPress={() => setCategory(item.slug)}
                style={({ pressed }) => ({
                  width: categoryWidth,
                  gap: spacing.sm,
                  opacity: pressed ? 0.75 : 1,
                  marginBottom: spacing.sm,
                })}
              >
                <PublicPhoto
                  source={item.image}
                  sourceAspectRatio={item.imageAspectRatio}
                  label={item.name}
                  width={categoryWidth}
                  aspectRatio={1.6}
                  style={{ borderRadius: radius.control }}
                />
                <View>
                  <Text style={{ ...typography.label, color: colors.text }}>
                    {item.name}
                  </Text>
                  <Text style={{ ...typography.caption, color: colors.muted }}>
                    {catalog.data!.availability[area]?.[item.slug] || 0} places
                  </Text>
                </View>
              </Pressable>
            )}
          />
        ) : (
          <FlatList
            key={`${area}-${category}-${search}`}
            data={results}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={{
              paddingHorizontal: spacing.page,
              paddingBottom: spacing.page,
              gap: spacing.page,
            }}
            renderItem={({ item }) => (
              <PlaceCard
                place={item}
                width={width - spacing.page * 2}
                onPress={() => openPlace(item)}
              />
            )}
            ListEmptyComponent={
              <StatusPanel
                title={
                  places.isError
                    ? "Places couldn’t load"
                    : places.isPaused
                      ? "Connect to load places"
                      : places.isPending
                        ? "Finding places…"
                        : places.hasNextPage
                          ? "No places on this page"
                          : "No places found"
                }
                loading={places.isFetching}
                message={
                  places.isError
                    ? "Check your connection and try again."
                    : places.isPending
                      ? undefined
                      : places.hasNextPage
                        ? "Load another page to keep exploring."
                        : "Try another category or a different search."
                }
                onRetry={
                  places.isError ? () => void places.refetch() : undefined
                }
              />
            }
            ListFooterComponent={
              places.hasNextPage || (places.isError && results.length > 0) ? (
                <View style={{ gap: spacing.md }}>
                  {places.isError && results.length > 0 && (
                    <StatusPanel
                      title="Couldn’t refresh places"
                      message="Your previous results are still here."
                      onRetry={() => void places.refetch()}
                    />
                  )}
                  {places.hasNextPage && (
                    <Action
                      label="Load more places"
                      variant="secondary"
                      busy={places.isFetching}
                      onPress={() => void places.fetchNextPage()}
                    />
                  )}
                </View>
              ) : undefined
            }
          />
        )}
      </View>
    </View>
  );
}
