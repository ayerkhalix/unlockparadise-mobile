import { useEffect, useRef, useState, type ComponentRef } from "react";
import { isRunningInExpoGo } from "expo";
import { Image } from "expo-image";
import { View } from "react-native";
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
}: MapCanvasProps) {
  const camera =
    useRef<ComponentRef<typeof import("@rnmapbox/maps").Camera>>(null);
  const [ready, setReady] = useState(false);
  const overviewSet = useRef(false);
  const selected = areas.find((area) => area.slug === selectedArea);
  const longitude = selected?.coords[0];
  const latitude = selected?.coords[1];
  useEffect(() => {
    if (!ready || selectedArea || !areas.length || overviewSet.current) return;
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
      [64, 40, 40, 40],
      0,
    );
  }, [areas, ready, selectedArea]);
  useEffect(() => {
    if (!NativeMap || !token?.startsWith("pk."))
      onUnavailable(
        NativeMap
          ? "Map is not configured. Browse places below."
          : "Map preview · Open the development build for the interactive map.",
      );
  }, [onUnavailable]);
  useEffect(() => {
    if (ready && longitude !== undefined && latitude !== undefined)
      camera.current?.setCamera({
        centerCoordinate: [longitude, latitude],
        zoomLevel: 10,
        animationDuration: 0,
      });
  }, [longitude, latitude, ready]);
  useEffect(() => {
    if (ready && location)
      camera.current?.setCamera({
        centerCoordinate: location,
        zoomLevel: 12,
        animationDuration: 0,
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
        style={{ flex: 1 }}
        styleURL="mapbox://styles/mapbox/satellite-streets-v12"
        logoPosition={{ bottom: spacing.sm, left: spacing.sm }}
        attributionPosition={{ bottom: spacing.sm, right: spacing.sm }}
        scaleBarEnabled={false}
        compassEnabled
        compassPosition={{ top: spacing.sm, left: spacing.sm }}
        onDidFinishLoadingMap={() => {
          setReady(true);
          onUnavailable("");
        }}
        onMapLoadingError={() =>
          onUnavailable(
            "Map tiles couldn’t load. Browse the list or retry the map.",
          )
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
              circleRadius: ["case", ["get", "selected"], 10, 7],
              circleColor: palette.dark.accent,
              circleStrokeColor: palette.dark.background,
              circleStrokeWidth: 3,
            }}
          />
          <NativeMap.SymbolLayer
            id="area-labels"
            style={{
              textField: ["get", "name"],
              textSize: 13,
              textVariableAnchor: ["left", "right", "top", "bottom"],
              textRadialOffset: 1.25,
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
