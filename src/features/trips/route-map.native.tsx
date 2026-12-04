import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import { View } from "react-native";
import { StatusPanel } from "@/components/status-panel";
import { Action } from "@/components/action";
import { hasMapToken, NativeMap } from "@/features/map/native-mapbox";
import { brand, spacing, useAppTheme } from "@/theme";
import type { RoutePoint } from "./route-map";

export function RouteMap({ points }: { points: RoutePoint[] }) {
  const { colors } = useAppTheme();
  const zoom = useRef(12);
  const camera =
    useRef<ComponentRef<typeof import("@rnmapbox/maps").Camera>>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const coordinates = points.map((point) => point.coordinates);
  const signature = JSON.stringify(coordinates);
  const fitRoute = useCallback(() => {
    if (!ready) return;
    const positions: [number, number][] = JSON.parse(signature);
    if (!positions.length) return;
    const ne = [
      Math.max(...positions.map(([lng]) => lng)),
      Math.max(...positions.map(([, lat]) => lat)),
    ];
    const sw = [
      Math.min(...positions.map(([lng]) => lng)),
      Math.min(...positions.map(([, lat]) => lat)),
    ];
    if (ne[0] === sw[0] && ne[1] === sw[1]) {
      camera.current?.setCamera({
        centerCoordinate: positions[0],
        zoomLevel: 13,
        animationDuration: 0,
      });
    } else
      camera.current?.fitBounds(
        [ne[0] + 0.002, ne[1] + 0.002],
        [sw[0] - 0.002, sw[1] - 0.002],
        [48, 46, 52, 46],
        0,
      );
  }, [ready, signature]);
  useEffect(fitRoute, [fitRoute]);
  if (!NativeMap || !hasMapToken)
    return (
      <StatusPanel
        title="Live route map"
        message="Open this itinerary in the development build to view its map."
      />
    );
  if (error)
    return (
      <StatusPanel
        title="Couldn’t load the route map"
        onRetry={() => {
          setReady(false);
          setError(false);
          setAttempt((value) => value + 1);
        }}
      />
    );
  return (
    <View style={{ height: 300, backgroundColor: brand.mapWater }}>
      <NativeMap.MapView
        key={attempt}
        style={{ flex: 1 }}
        styleURL="mapbox://styles/mapbox/satellite-streets-v12"
        scaleBarEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        zoomEnabled
        scrollEnabled
        onCameraChanged={({ properties }) => {
          zoom.current = properties.zoom;
        }}
        onDidFinishLoadingMap={() => setReady(true)}
        onMapLoadingError={() => {
          if (!ready) setError(true);
        }}
      >
        <NativeMap.Camera
          ref={camera}
          defaultSettings={{ centerCoordinate: coordinates[0], zoomLevel: 10 }}
        />
        {coordinates.length > 1 && (
          <NativeMap.ShapeSource
            id="itinerary-path"
            shape={{
              type: "Feature",
              properties: {},
              geometry: { type: "LineString", coordinates },
            }}
          >
            <NativeMap.LineLayer
              id="itinerary-path-line"
              style={{
                lineColor: "#80e5d3",
                lineWidth: 3,
                lineDasharray: [2, 1.3],
                lineCap: "round",
                lineJoin: "round",
              }}
            />
          </NativeMap.ShapeSource>
        )}
        <NativeMap.ShapeSource
          id="itinerary-stops"
          shape={{
            type: "FeatureCollection",
            features: points.map((point) => ({
              type: "Feature",
              geometry: { type: "Point", coordinates: point.coordinates },
              properties: { number: String(point.number) },
            })),
          }}
        >
          <NativeMap.CircleLayer
            id="itinerary-pins"
            style={{
              circleColor: "#0b6b64",
              circleStrokeColor: "#ffffff",
              circleStrokeWidth: 2,
              circleRadius: 12,
            }}
          />
          <NativeMap.SymbolLayer
            id="itinerary-labels"
            style={{
              textField: ["get", "number"],
              textSize: 12,
              textColor: "#ffffff",
              textAllowOverlap: true,
            }}
          />
        </NativeMap.ShapeSource>
      </NativeMap.MapView>
      <View
        style={{
          position: "absolute",
          top: spacing.xs,
          right: spacing.xs,
          flexDirection: "row",
          gap: spacing.xs,
        }}
      >
        <Action
          variant="secondary"
          label="Zoom out"
          displayLabel="−"
          style={{ backgroundColor: colors.surface }}
          onPress={() =>
            camera.current?.zoomTo(Math.max(3, zoom.current - 1), 0)
          }
        />
        <Action
          variant="secondary"
          label="Zoom in"
          displayLabel="+"
          style={{ backgroundColor: colors.surface }}
          onPress={() =>
            camera.current?.zoomTo(Math.min(20, zoom.current + 1), 0)
          }
        />
        <Action variant="secondary" label="Fit route" onPress={fitRoute} />
      </View>
    </View>
  );
}
