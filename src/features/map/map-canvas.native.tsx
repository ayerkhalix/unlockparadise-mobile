import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import { isRunningInExpoGo } from "expo";
import { Image } from "expo-image";
import { AccessibilityInfo, View } from "react-native";
import type { MapCanvasProps } from "./map-canvas.types";
import { brand, palette, spacing } from "@/theme";

// Mapbox cannot be evaluated in Expo Go; retain a clearly labeled fallback.
const NativeMap = !isRunningInExpoGo()
  ? // Native imports must stay behind the Expo Go guard.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require("@rnmapbox/maps")
      .default as typeof import("@rnmapbox/maps").default)
  : null;
const token = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;
if (NativeMap && token?.startsWith("pk.")) NativeMap.setAccessToken(token);

export function MapCanvas({
  areas,
  selectedArea,
  onSelectArea,
  onUnavailable,
  location,
  visible,
  overlayTop,
  overlayBottom,
  onTipMarker,
}: MapCanvasProps) {
  const map =
    useRef<ComponentRef<typeof import("@rnmapbox/maps").MapView>>(null);
  const camera =
    useRef<ComponentRef<typeof import("@rnmapbox/maps").Camera>>(null);
  const [ready, setReady] = useState(false);
  const overviewSet = useRef(false);
  const reduceMotion = useRef(true);
  const markerRevision = useRef(0);
  const visibleMarker = useRef(false);
  const cancelMarkerRead = useCallback(() => {
    markerRevision.current++;
  }, []);
  const resolveMarker = useCallback(async () => {
    if (!onTipMarker || !visible || !ready || !map.current) return;
    const rev = ++markerRevision.current;
    const view = map.current;
    const bounds = await view.getVisibleBounds().catch(() => undefined);
    if (markerRevision.current !== rev || !bounds) return;
    // Choose only public areas inside the viewport. The hint layer checks clipping by the toolbar and shelf.
    const [northEast, southWest] = bounds;
    const choices = areas.filter(
      ({ coords: [lng, lat] }) =>
        lng >= southWest[0] &&
        lng <= northEast[0] &&
        lat >= southWest[1] &&
        lat <= northEast[1],
    );
    const first =
      choices.find(({ slug }) => slug === selectedArea) ?? choices[0];
    const point = first
      ? await view.getPointInView(first.coords).catch(() => undefined)
      : undefined;
    if (markerRevision.current !== rev) return;
    visibleMarker.current = !!point;
    onTipMarker(
      point
        ? { x: point[0] - 14, y: point[1] - 14, width: 28, height: 28 }
        : undefined,
    );
  }, [areas, onTipMarker, ready, selectedArea, visible]);
  useEffect(() => {
    void resolveMarker();
    return cancelMarkerRead;
  }, [cancelMarkerRead, resolveMarker]);
  const selected = areas.find((area) => area.slug === selectedArea);
  const longitude = selected?.coords[0];
  const latitude = selected?.coords[1];
  useEffect(() => {
    if (!NativeMap || !token?.startsWith("pk.")) return;
    let useInitialValue = true;
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (value) => {
        useInitialValue = false;
        reduceMotion.current = value;
      },
    );
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (useInitialValue) reduceMotion.current = value;
      })
      .catch(() => {});
    return () => {
      useInitialValue = false;
      subscription.remove();
    };
  }, []);
  useEffect(() => {
    if (selectedArea) {
      overviewSet.current = false;
      return;
    }
    if (!ready || !visible || !areas.length || overviewSet.current) return;
    overviewSet.current = true;
    camera.current?.fitBounds(
      [
        Math.max(...areas.map((area) => area.coords[0])),
        Math.max(...areas.map((area) => area.coords[1])),
      ],
      [
        Math.min(...areas.map((area) => area.coords[0])),
        Math.min(...areas.map((area) => area.coords[1])),
      ],
      [overlayTop + 38, 48, Math.min(overlayBottom, 115) + 34, 48],
      0,
    );
  }, [areas, overlayBottom, overlayTop, ready, selectedArea, visible]);
  useEffect(() => {
    if (!NativeMap || !token?.startsWith("pk."))
      onUnavailable(
        NativeMap
          ? "Map is unavailable. Switch to list view to browse."
          : "Map preview · Live map in the development build",
      );
  }, [onUnavailable]);
  useEffect(() => {
    if (ready && longitude !== undefined && latitude !== undefined)
      camera.current?.setCamera({
        centerCoordinate: [longitude, latitude],
        zoomLevel: 10,
        animationMode: "easeTo",
        animationDuration: reduceMotion.current ? 0 : 300,
      });
  }, [longitude, latitude, ready]);
  useEffect(() => {
    if (ready && location)
      camera.current?.setCamera({
        centerCoordinate: location,
        zoomLevel: 12,
        animationMode: "easeTo",
        animationDuration: reduceMotion.current ? 0 : 300,
      });
  }, [location, ready]);
  useEffect(() => {
    if (!NativeMap || !token?.startsWith("pk.") || ready) return;
    const timer = setTimeout(
      () =>
        onUnavailable(
          "Map tiles are taking longer to load. Browse the list while they load.",
        ),
      12000,
    );
    return () => clearTimeout(timer);
  }, [ready, onUnavailable]);
  if (!NativeMap || !token?.startsWith("pk."))
    return (
      <Image
        source={require("../../../assets/brand/palawan.svg")}
        style={{ flex: 1 }}
        contentFit="contain"
        accessibilityLabel="Static Palawan overview"
      />
    );
  const shape: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: areas.map((area) => ({
      type: "Feature",
      id: area.slug,
      geometry: { type: "Point", coordinates: area.coords },
      properties: {
        slug: area.slug,
        name: area.name,
        selected: area.slug === selectedArea,
      },
    })),
  };
  return (
    <View style={{ flex: 1, backgroundColor: brand.mapWater }}>
      <NativeMap.MapView
        ref={map}
        style={{ flex: 1 }}
        styleURL="mapbox://styles/mapbox/satellite-streets-v12"
        logoPosition={{ bottom: overlayBottom + spacing.sm, left: spacing.md }}
        attributionPosition={{
          bottom: overlayBottom + spacing.sm,
          right: spacing.md,
        }}
        scaleBarEnabled={false}
        compassEnabled
        compassFadeWhenNorth
        compassPosition={{ top: overlayTop + spacing.sm, right: spacing.page }}
        onDidFinishLoadingMap={() => {
          setReady(true);
          onUnavailable("");
        }}
        onMapLoadingError={() =>
          onUnavailable(
            "Map tiles couldn’t load. Browse the list or retry the map.",
          )
        }
        onMapIdle={onTipMarker ? () => void resolveMarker() : undefined}
        onCameraChanged={
          onTipMarker
            ? () => {
                markerRevision.current++;
                if (visibleMarker.current) {
                  visibleMarker.current = false;
                  onTipMarker(undefined);
                }
              }
            : undefined
        }
      >
        <NativeMap.Camera
          ref={camera}
          defaultSettings={{ centerCoordinate: [119.0, 10.25], zoomLevel: 5.5 }}
        />
        <NativeMap.ShapeSource
          id="public-areas"
          shape={shape}
          hitbox={{ width: 48, height: 48 }}
          onPress={(event) => {
            const slug = event.features[0]?.properties?.slug;
            if (typeof slug === "string") onSelectArea(slug);
          }}
        >
          <NativeMap.CircleLayer
            id="area-points"
            style={{
              circleRadius: ["case", ["get", "selected"], 12, 8],
              circleColor: [
                "case",
                ["get", "selected"],
                brand.explorerPlus,
                brand.mapPin,
              ],
              circleStrokeColor: brand.photoPanel,
              circleStrokeWidth: 2,
            }}
          />
          <NativeMap.CircleLayer
            id="area-pin-centers"
            style={{
              circleRadius: ["case", ["get", "selected"], 5, 3],
              circleColor: brand.photoPanel,
            }}
          />
          <NativeMap.SymbolLayer
            id="area-labels"
            style={{
              textField: ["get", "name"],
              textSize: 13,
              textVariableAnchor: ["bottom", "top", "left", "right"],
              textRadialOffset: 1.15,
              textColor: palette.dark.text,
              textHaloColor: palette.dark.background,
              textHaloWidth: 2,
            }}
          />
        </NativeMap.ShapeSource>
        {location && (
          <NativeMap.ShapeSource
            id="my-location"
            shape={{ type: "Point", coordinates: location }}
          >
            <NativeMap.CircleLayer
              id="my-location-dot"
              style={{
                circleRadius: 7,
                circleColor: brand.explorer,
                circleStrokeColor: brand.photoPanel,
                circleStrokeWidth: 3,
              }}
            />
          </NativeMap.ShapeSource>
        )}
      </NativeMap.MapView>
    </View>
  );
}
