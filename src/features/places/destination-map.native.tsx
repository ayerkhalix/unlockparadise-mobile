import { useRef, useState, type ComponentRef } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Action } from "@/components/action";
import { RoundAction } from "@/components/round-action";
import { StatusPanel } from "@/components/status-panel";
import { hasMapToken, NativeMap } from "@/features/map/native-mapbox";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { brand, radius, spacing, useAppTheme } from "@/theme";
import type { DestinationMapProps } from "./destination-map";

const initialZoom = 14;
const minZoom = 3;
const maxZoom = 20;
const guideGestures = {
  doubleTapToZoomInEnabled: true,
  pinchPanEnabled: true,
  pinchZoomEnabled: true,
  quickZoomEnabled: true,
  simultaneousRotateAndPinchZoomEnabled: false,
};

export function DestinationMap({
  destination,
  accessPoints,
  onOpenMaps,
}: DestinationMapProps) {
  const camera =
    useRef<ComponentRef<typeof import("@rnmapbox/maps").Camera>>(null);
  const zoom = useRef(initialZoom);
  const { height } = useWindowDimensions();
  const { colors } = useAppTheme();
  const { reduceMotion } = useAccessibilityPreferences();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [readyAttempt, setReadyAttempt] = useState<number>();
  const ready = readyAttempt === attempt;
  if (!NativeMap || !hasMapToken)
    return (
      <Action label="Open in Maps" trailingIcon="pin" onPress={onOpenMaps} />
    );
  if (failed)
    return (
      <View style={{ gap: spacing.sm }}>
        <StatusPanel
          inset={false}
          title="Map couldn’t load"
          onRetry={() => {
            setFailed(false);
            setAttempt((value) => value + 1);
          }}
        />
        <Action label="Open in Maps" trailingIcon="pin" onPress={onOpenMaps} />
      </View>
    );
  const points = [
    destination,
    ...accessPoints.map(({ longitude, latitude }) => [longitude, latitude]),
  ];
  const pins: GeoJSON.FeatureCollection<GeoJSON.Point> = {
    type: "FeatureCollection",
    features: points.map((coordinates, index) => ({
      type: "Feature",
      properties: { destination: index === 0 },
      geometry: { type: "Point", coordinates },
    })),
  };
  const destinationPin = ["==", ["get", "destination"], true] as const;
  const controlStyle = {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: StyleSheet.hairlineWidth,
  };
  const animationDuration = reduceMotion === false ? 240 : 0;
  function zoomBy(delta: number) {
    const next = Math.max(minZoom, Math.min(maxZoom, zoom.current + delta));
    zoom.current = next;
    camera.current?.zoomTo(next, animationDuration);
  }

  function fitPins(duration: number) {
    if (
      points.every(
        ([lng, lat]) => lng === destination[0] && lat === destination[1],
      )
    ) {
      camera.current?.setCamera({
        centerCoordinate: destination,
        zoomLevel: initialZoom,
        animationMode: "easeTo",
        animationDuration: duration,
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
        duration,
      );
    }
  }
  return (
    <View
      style={{ borderRadius: radius.card, overflow: "hidden", gap: spacing.xs }}
    >
      <View
        style={{
          height: Math.max(248, Math.min(340, height * 0.39)),
          backgroundColor: brand.mapWater,
        }}
        accessibilityLabel="Map with the destination pin and published access points"
      >
        <NativeMap.MapView
          key={attempt}
          style={{ flex: 1 }}
          styleURL="mapbox://styles/mapbox/satellite-streets-v12"
          surfaceView={false}
          requestDisallowInterceptTouchEvent
          gestureSettings={guideGestures}
          scaleBarEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          attributionPosition={{ bottom: spacing.sm, left: 100 }}
          onDidFinishLoadingMap={() => {
            if (ready) return;
            fitPins(0);
            setReadyAttempt(attempt);
          }}
          onMapIdle={({ properties }) => {
            zoom.current = properties.zoom;
          }}
          onMapLoadingError={(error) => {
            if (!ready && (!error || error.type === "style")) setFailed(true);
          }}
        >
          <NativeMap.Camera
            ref={camera}
            minZoomLevel={minZoom}
            maxZoomLevel={maxZoom}
            defaultSettings={{
              centerCoordinate: destination,
              zoomLevel: initialZoom,
            }}
          />
          <NativeMap.ShapeSource id="guide-pins" shape={pins}>
            <NativeMap.CircleLayer
              id="guide-access-markers"
              filter={["==", ["get", "destination"], false]}
              style={{
                circleRadius: 6,
                circleColor: brand.mapPin,
                circleStrokeColor: brand.photoPanel,
                circleStrokeWidth: 2,
              }}
            />
            <NativeMap.CircleLayer
              id="guide-destination"
              filter={destinationPin}
              style={{
                circleRadius: 10,
                circleColor: brand.explorerPlus,
                circleStrokeWidth: 3,
                circleStrokeColor: brand.photoPanel,
              }}
            />
            <NativeMap.CircleLayer
              id="guide-destination-center"
              filter={destinationPin}
              style={{ circleRadius: 3, circleColor: brand.photoInk }}
            />
          </NativeMap.ShapeSource>
        </NativeMap.MapView>
        <View
          style={{
            position: "absolute",
            right: spacing.sm,
            bottom: spacing.md,
            gap: spacing.xs,
          }}
        >
          <RoundAction
            icon="add"
            label="Zoom in"
            disabled={!ready}
            color={colors.text}
            style={controlStyle}
            onPress={() => zoomBy(1)}
          />
          <RoundAction
            icon="subtract"
            label="Zoom out"
            disabled={!ready}
            color={colors.text}
            style={controlStyle}
            onPress={() => zoomBy(-1)}
          />
        </View>
      </View>
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}
      >
        <Action
          compact
          variant="secondary"
          label="Center map"
          displayLabel="Center"
          disabled={!ready}
          onPress={() => fitPins(animationDuration)}
        />
        <Action
          label="Open in Maps"
          trailingIcon="pin"
          style={{ flex: 1 }}
          onPress={onOpenMaps}
        />
      </View>
    </View>
  );
}
