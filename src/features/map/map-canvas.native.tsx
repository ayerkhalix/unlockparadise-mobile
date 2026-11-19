import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import { Image } from "expo-image";
import { AccessibilityInfo, View, type LayoutRectangle } from "react-native";
import type { MapCanvasProps } from "./map-canvas.types";
import { brand, palette, spacing } from "@/theme";
import { hasMapToken, NativeMap } from "./native-mapbox";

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
  const [viewport, setViewport] = useState<LayoutRectangle>();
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
    if (!NativeMap || !hasMapToken) return;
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
    if (!ready || !visible || !areas.length || !viewport || overviewSet.current)
      return;
    overviewSet.current = true;
    const west = Math.min(...areas.map((area) => area.coords[0]));
    const east = Math.max(...areas.map((area) => area.coords[0]));
    const south = Math.min(...areas.map((area) => area.coords[1]));
    const north = Math.max(...areas.map((area) => area.coords[1]));
    const top = overlayTop + spacing.lg;
    const bottom = Math.min(overlayBottom, viewport.height * 0.53) + spacing.xl;
    const latitudeToWorldY = (latitude: number) =>
      Math.asinh(Math.tan((latitude * Math.PI) / 180)) / (2 * Math.PI);
    // Center the public bounds in the visible map, independently of Mapbox's
    // previous camera padding. No camera updates run while the sheet is dragged.
    const spanX = Math.max(0.001, (east - west) / 360);
    const spanY = Math.max(
      0.001,
      latitudeToWorldY(north) - latitudeToWorldY(south),
    );
    const zoom = Math.log2(
      Math.min(
        Math.max(72, viewport.width - 64) / (512 * spanX),
        Math.max(72, viewport.height - top - bottom) / (512 * spanY),
      ),
    );
    camera.current?.setCamera({
      centerCoordinate: [(east + west) / 2, (north + south) / 2],
      zoomLevel: Math.min(8, zoom),
      padding: {
        paddingTop: top,
        paddingBottom: bottom,
        paddingLeft: 32,
        paddingRight: 32,
      },
      animationDuration: 0,
    });
  }, [
    areas,
    overlayBottom,
    overlayTop,
    ready,
    selectedArea,
    viewport,
    visible,
  ]);
  useEffect(() => {
    if (!NativeMap || !hasMapToken)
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
    if (!NativeMap || !hasMapToken || ready) return;
    const timer = setTimeout(
      () =>
        onUnavailable(
          "Map tiles are taking longer to load. Browse the list while they load.",
        ),
      12000,
    );
    return () => clearTimeout(timer);
  }, [ready, onUnavailable]);
  if (!NativeMap || !hasMapToken)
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
    <View
      onLayout={(event) => setViewport(event.nativeEvent.layout)}
      style={{ flex: 1, backgroundColor: brand.mapWater }}
    >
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
