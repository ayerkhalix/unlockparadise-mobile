import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Image } from "expo-image";
import { View, type LayoutRectangle } from "react-native";
import type { MapState, SymbolLayerStyle } from "@rnmapbox/maps";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { discoveryAreaLabels, type MapCanvasProps } from "./map-canvas.types";
import { brand, loadingMotion, palette, spacing } from "@/theme";
import Storage from "@/lib/startup/settings-storage";
import { readBounded } from "@/lib/startup/welcome-state";
import {
  mapCameraKey,
  overviewCamera,
  parseMapCamera,
  type MapCamera,
} from "./map-camera";
import { PalawanMapPlaceholder } from "./palawan-map-placeholder";
import { hasMapToken, NativeMap } from "./native-mapbox";

const areaZoom = 13;
const flightDuration = 2200;
const areaLabelStyle: SymbolLayerStyle = {
  textField: ["get", "name"],
  textSize: 13,
  textRadialOffset: 1.15,
  textColor: palette.dark.text,
  textHaloColor: palette.dark.background,
  textHaloWidth: 2,
};

export function MapCanvas({
  mapAttempt,
  areas,
  selectedArea,
  onSelectArea,
  onAreaArrival,
  onUnavailable,
  onReady,
  onSurfaceReady,
  location,
  visible,
  overlayTop,
  overlayBottom,
  areaRevealHeight,
}: MapCanvasProps) {
  const camera =
    useRef<ComponentRef<typeof import("@rnmapbox/maps").Camera>>(null);
  const [readyAttempt, setReadyAttempt] = useState<number>();
  const ready = readyAttempt === mapAttempt;
  const [viewport, setViewport] = useState<LayoutRectangle>();
  const [stored, setStored] = useState<MapCamera | null>();
  const [initial, setInitial] = useState<{
    camera: MapCamera;
    inset: { top: number; bottom: number; left: number; right: number };
  }>();
  const renderedAttempt = useRef<number>(undefined);
  const loadedStyleAttempt = useRef<number>(undefined);
  const lastPersisted = useRef("");
  const { reduceMotion } = useAccessibilityPreferences();
  const lastView = useRef<MapState["properties"] | null>(null);
  const previousView = useRef<MapState["properties"] | null>(null);
  const flight = useRef<{
    target: number[];
    complete: () => void;
  } | null>(null);
  const selected = areas.find((area) => area.slug === selectedArea);
  const longitude = selected?.coords[0];
  const latitude = selected?.coords[1];
  useEffect(() => {
    if (!visible || stored !== undefined || !NativeMap || !hasMapToken) return;
    let active = true;
    void readBounded(() => Storage.getItem(mapCameraKey), 550).then((raw) => {
      if (active) {
        const restored = parseMapCamera(raw);
        lastPersisted.current = restored ? JSON.stringify(restored) : "";
        setStored(restored);
      }
    });
    return () => {
      active = false;
    };
  }, [stored, visible]);

  if (
    !initial &&
    viewport?.width &&
    viewport.height &&
    stored !== undefined &&
    visible
  ) {
    const inset = {
      top: Math.min(overlayTop + spacing.lg, viewport.height * 0.25),
      bottom: spacing.xl,
      left: 32,
      right: 32,
    };
    setInitial({ camera: stored ?? overviewCamera(viewport, inset), inset });
  }

  function finishReveal() {
    if (
      renderedAttempt.current === mapAttempt ||
      loadedStyleAttempt.current !== mapAttempt
    )
      return;
    renderedAttempt.current = mapAttempt;
    setReadyAttempt(mapAttempt);
    onUnavailable();
    onReady();
    onSurfaceReady();
  }

  function rememberCamera(properties: MapState["properties"]) {
    // A selected area's camera belongs to the open sheet. Resume the last
    // freely browsed position when a cold launch starts without that sheet.
    if (
      renderedAttempt.current !== mapAttempt ||
      !visible ||
      selectedArea ||
      previousView.current
    )
      return;
    const serialized = JSON.stringify({
      center: properties.center,
      zoom: properties.zoom,
      bearing: properties.heading,
      pitch: properties.pitch,
    });
    if (serialized === lastPersisted.current || !parseMapCamera(serialized))
      return;
    lastPersisted.current = serialized;
    void Storage.setItem(mapCameraKey, serialized).catch(() => {});
  }
  useEffect(() => {
    if (!NativeMap || !hasMapToken)
      onUnavailable({
        kind: "preview",
        message: NativeMap
          ? "Map unavailable"
          : "Map preview · Live map in the development build",
      });
  }, [onUnavailable]);
  useEffect(() => {
    if (!ready || !viewport || !camera.current) return;
    if (!selectedArea) {
      if (!previousView.current) return;
      const { center, zoom, pitch, heading } = previousView.current;
      previousView.current = null;
      camera.current.setCamera({
        centerCoordinate: center,
        zoomLevel: zoom,
        pitch,
        heading,
        padding: {
          paddingTop: overlayTop + spacing.lg,
          paddingBottom: spacing.xl,
          paddingLeft: 32,
          paddingRight: 32,
        },
        animationMode: "flyTo",
        animationDuration: reduceMotion === false ? 850 : 0,
      });
      return;
    }
    if (longitude === undefined || latitude === undefined) return;
    previousView.current ??= lastView.current;
    const duration = reduceMotion === false ? flightDuration : 0;
    const target = [longitude, latitude];
    const transition = {
      target,
      complete: () => {
        if (flight.current !== transition) return;
        flight.current = null;
        onAreaArrival(selectedArea);
      },
    };
    flight.current = transition;
    const topPadding = Math.min(overlayTop, viewport.height * 0.25);
    camera.current.setCamera({
      centerCoordinate: target,
      zoomLevel: areaZoom,
      pitch: duration ? 24 : 0,
      heading: duration ? 24 : 0,
      padding: {
        paddingTop: topPadding,
        paddingBottom: Math.min(areaRevealHeight, viewport.height - topPadding),
        paddingLeft: 0,
        paddingRight: 0,
      },
      animationMode: "flyTo",
      animationDuration: duration,
    });
    // Some offline styles do not emit idle even after their camera settles.
    const deadline = setTimeout(
      transition.complete,
      duration ? duration + 350 : 0,
    );
    return () => {
      clearTimeout(deadline);
      if (flight.current === transition) flight.current = null;
    };
  }, [
    areaRevealHeight,
    latitude,
    longitude,
    onAreaArrival,
    overlayTop,
    ready,
    reduceMotion,
    selectedArea,
    viewport,
  ]);
  useEffect(() => {
    if (ready && location)
      camera.current?.setCamera({
        centerCoordinate: location,
        zoomLevel: 12,
        animationMode: "easeTo",
        animationDuration: reduceMotion === false ? 300 : 0,
      });
  }, [location, ready, reduceMotion]);
  useEffect(() => {
    if (!initial || ready) return;
    const timer = setTimeout(() => onUnavailable({ kind: "tiles" }), 12000);
    return () => clearTimeout(timer);
  }, [initial, mapAttempt, ready, onUnavailable]);
  const shape: GeoJSON.FeatureCollection = useMemo(
    () => ({
      type: "FeatureCollection",
      features: areas.map((area, index) => ({
        type: "Feature",
        id: area.slug,
        geometry: { type: "Point", coordinates: area.coords },
        properties: {
          slug: area.slug,
          name: discoveryAreaLabels[area.slug] ?? area.name,
          selected: area.slug === selectedArea,
          batch: index % 2,
        },
      })),
    }),
    [areas, selectedArea],
  );

  if (!NativeMap || !hasMapToken)
    return (
      <Image
        source={require("../../../assets/brand/palawan.svg")}
        style={{ flex: 1 }}
        contentFit="contain"
        onDisplay={onSurfaceReady}
        onError={onSurfaceReady}
        accessibilityLabel="Static Palawan overview"
      />
    );
  const { MapView, Camera, ShapeSource, CircleLayer, SymbolLayer } = NativeMap;
  const animate = reduceMotion === false;
  const transition = (delay = 0) => ({
    duration: animate ? loadingMotion.markerReveal : 0,
    delay: animate ? delay : 0,
  });
  const markerLayers = [
    ...[0, 1].flatMap((batch) => {
      const filter = ["==", ["get", "batch"], batch] as const;
      const delay = batch * loadingMotion.markerStagger;
      return [
        <CircleLayer
          key={"area-points-" + batch}
          id={"area-points-" + batch}
          filter={[...filter]}
          style={{
            circleRadius: ready ? ["case", ["get", "selected"], 12, 8] : 6,
            circleColor: [
              "case",
              ["get", "selected"],
              brand.explorerPlus,
              brand.mapPin,
            ],
            circleStrokeColor: brand.photoPanel,
            circleStrokeWidth: 2,
            circleStrokeOpacity: ready ? 1 : 0,
            circleStrokeOpacityTransition: transition(delay),
            circleRadiusTransition: transition(delay),
            circleOpacity: ready ? 1 : 0,
            circleOpacityTransition: transition(delay),
          }}
        />,
        <CircleLayer
          key={"area-pin-centers-" + batch}
          id={"area-pin-centers-" + batch}
          filter={[...filter]}
          style={{
            circleRadius: ["case", ["get", "selected"], 5, 3],
            circleColor: brand.photoPanel,
            circleOpacity: ready ? 1 : 0,
            circleOpacityTransition: transition(delay),
          }}
        />,
      ];
    }),
    <SymbolLayer
      key="area-labels"
      id="area-labels"
      filter={["!=", ["get", "slug"], "puerto-princesa"]}
      style={{
        ...areaLabelStyle,
        textOpacity: ready ? 1 : 0,
        textOpacityTransition: transition(loadingMotion.markerStagger * 2),
        textVariableAnchor: ["bottom", "top", "left", "right"],
      }}
    />,
    <SymbolLayer
      key="puerto-princesa-label"
      id="puerto-princesa-label"
      filter={["==", ["get", "slug"], "puerto-princesa"]}
      style={{
        ...areaLabelStyle,
        textOpacity: ready ? 1 : 0,
        textOpacityTransition: transition(loadingMotion.markerStagger * 2),
        textVariableAnchor: ["right", "left", "bottom", "top"],
      }}
    />,
  ];
  return (
    <View
      onLayout={(event) => setViewport(event.nativeEvent.layout)}
      style={{ flex: 1, backgroundColor: brand.mapOcean }}
    >
      {initial && viewport && (
        <>
          <MapView
            key={mapAttempt}
            style={{ flex: 1 }}
            styleURL="mapbox://styles/mapbox/satellite-v9"
            projection="mercator"
            scrollEnabled={ready}
            zoomEnabled={ready}
            pitchEnabled={ready}
            rotateEnabled={ready}
            logoPosition={{
              bottom: overlayBottom + spacing.sm,
              left: spacing.md,
            }}
            attributionPosition={{
              bottom: overlayBottom + spacing.sm,
              right: spacing.md,
            }}
            scaleBarEnabled={false}
            compassEnabled
            compassFadeWhenNorth
            compassPosition={{
              top: overlayTop + spacing.sm,
              right: spacing.page,
            }}
            onDidFinishLoadingStyle={() => {
              loadedStyleAttempt.current = mapAttempt;
            }}
            onDidFinishLoadingMap={() => {
              loadedStyleAttempt.current = mapAttempt;
            }}
            onDidFinishRenderingFrameFully={finishReveal}
            onDidFinishRenderingMapFully={finishReveal}
            onMapLoadingError={(error) => {
              if (
                renderedAttempt.current !== mapAttempt &&
                error?.type === "style"
              )
                onUnavailable({ kind: "tiles" });
            }}
            onCameraChanged={({ properties }) => {
              lastView.current = properties;
            }}
            onMapIdle={({ properties }) => {
              lastView.current = properties;
              rememberCamera(properties);
              const pending = flight.current;
              if (
                pending &&
                Math.abs(properties.zoom - areaZoom) < 0.05 &&
                Math.abs(properties.center[0] - pending.target[0]) < 0.005 &&
                Math.abs(properties.center[1] - pending.target[1]) < 0.005
              )
                pending.complete();
            }}
          >
            <Camera
              ref={camera}
              defaultSettings={{
                centerCoordinate: initial.camera.center,
                zoomLevel: initial.camera.zoom,
                heading: initial.camera.bearing,
                pitch: initial.camera.pitch,
                padding: {
                  paddingTop: initial.inset.top,
                  paddingBottom: initial.inset.bottom,
                  paddingLeft: initial.inset.left,
                  paddingRight: initial.inset.right,
                },
              }}
            />
            <ShapeSource
              id="public-areas"
              shape={shape}
              hitbox={{ width: 48, height: 48 }}
              onPress={(event) => {
                const slug = event.features[0]?.properties?.slug;
                if (ready && typeof slug === "string") onSelectArea(slug);
              }}
            >
              {markerLayers}
            </ShapeSource>
            {location && (
              <ShapeSource
                id="my-location"
                shape={{ type: "Point", coordinates: location }}
              >
                <CircleLayer
                  id="my-location-dot"
                  style={{
                    circleRadius: 7,
                    circleColor: brand.explorer,
                    circleStrokeColor: brand.photoPanel,
                    circleStrokeWidth: 3,
                  }}
                />
              </ShapeSource>
            )}
          </MapView>
          <PalawanMapPlaceholder
            camera={initial.camera}
            view={viewport}
            inset={initial.inset}
            revealed={ready}
            visible={visible}
            motion={animate}
            onSurfaceReady={onSurfaceReady}
          />
        </>
      )}
    </View>
  );
}
