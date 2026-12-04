import { useRef, useState, type ComponentRef } from "react";
import { View } from "react-native";
import { Action } from "@/components/action";
import { StatusPanel } from "@/components/status-panel";
import { hasMapToken, NativeMap } from "@/features/map/native-mapbox";
import { brand, radius, spacing } from "@/theme";
import type { DestinationMapProps } from "./destination-map";

export function DestinationMap({
  destination,
  accessPoints,
}: DestinationMapProps) {
  const camera =
    useRef<ComponentRef<typeof import("@rnmapbox/maps").Camera>>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  if (!NativeMap || !hasMapToken) return null;
  if (failed)
    return (
      <StatusPanel
        inset={false}
        title="Map couldn’t load"
        onRetry={() => {
          setFailed(false);
          setAttempt((value) => value + 1);
        }}
      />
    );
  const markers = accessPoints.map((point) => ({
    type: "Feature" as const,
    properties: { name: point.name },
    geometry: {
      type: "Point" as const,
      coordinates: [point.longitude, point.latitude],
    },
  }));
  function fitPins() {
    const points = [
      destination,
      ...markers.map((marker) => marker.geometry.coordinates),
    ];
    if (
      points.every(
        ([lng, lat]) => lng === destination[0] && lat === destination[1],
      )
    ) {
      camera.current?.setCamera({
        centerCoordinate: destination,
        zoomLevel: 14,
        animationDuration: 0,
      });
    } else {
      camera.current?.fitBounds(
        [
          Math.max(...points.map(([lng]) => lng)) + 0.001,
          Math.max(...points.map(([, lat]) => lat)) + 0.001,
        ],
        [
          Math.min(...points.map(([lng]) => lng)) - 0.001,
          Math.min(...points.map(([, lat]) => lat)) - 0.001,
        ],
        36,
        0,
      );
    }
  }
  return (
    <View
      style={{ borderRadius: radius.card, overflow: "hidden", gap: spacing.xs }}
    >
      <View
        style={{ height: 248, backgroundColor: brand.mapWater }}
        accessibilityLabel="Map with the destination pin and published access points"
      >
        <NativeMap.MapView
          key={attempt}
          style={{ flex: 1 }}
          styleURL="mapbox://styles/mapbox/satellite-streets-v12"
          scaleBarEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          onDidFinishLoadingMap={fitPins}
          onMapLoadingError={() => setFailed(true)}
        >
          <NativeMap.Camera
            ref={camera}
            defaultSettings={{ centerCoordinate: destination, zoomLevel: 14 }}
          />
          <NativeMap.ShapeSource
            id="guide-access-points"
            shape={{ type: "FeatureCollection", features: markers }}
          >
            <NativeMap.CircleLayer
              id="guide-access-markers"
              style={{
                circleRadius: 6,
                circleColor: brand.mapPin,
                circleStrokeColor: brand.photoPanel,
                circleStrokeWidth: 2,
              }}
            />
          </NativeMap.ShapeSource>
          <NativeMap.PointAnnotation
            id="guide-destination"
            coordinate={destination}
            title="Destination"
          >
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: brand.explorerPlus,
                borderWidth: 3,
                borderColor: brand.photoPanel,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: brand.photoInk,
                }}
              />
            </View>
          </NativeMap.PointAnnotation>
        </NativeMap.MapView>
      </View>
      <Action variant="quiet" label="Fit destination map" onPress={fitPins} />
    </View>
  );
}
