import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import { Image } from "expo-image";
import { View, type LayoutRectangle } from "react-native";
import type { MapState, SymbolLayerStyle } from "@rnmapbox/maps";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { LaunchInProgress } from "@/lib/startup/map-surface";
import { discoveryAreaLabels, type MapCanvasProps } from "./map-canvas.types";
import { brand, loadingMotion, palette, spacing } from "@/theme";
import { overviewCamera, type MapCamera } from "./map-camera";
import { PalawanMapPlaceholder } from "./palawan-map-placeholder";
import { hasMapToken, NativeMap } from "./native-mapbox";

const areaZoom = 13;
// The staging mobile map opens the sheet before the area flight lands.
const flightDuration = 1500;
const sheetRevealDelay = 800;
const startupMapBudget = 550;
type OpeningSurface = "coast" | "satellite";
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
  onAreaReveal,
  onUnavailable,
  onReady,
  onSurfaceReady,
  startup,
  location,
  visible,
  overlayTop,
  overlayBottom,
}: MapCanvasProps) {
  const camera =
    useRef<ComponentRef<typeof import("@rnmapbox/maps").Camera>>(null);
  const [readyAttempt, setReadyAttempt] = useState<number>();
  const ready = readyAttempt === mapAttempt;
  const launching = useContext(LaunchInProgress);
  const [openingSurface, setOpeningSurface] = useState<OpeningSurface>();
  const [allowStartupCoast, setAllowStartupCoast] = useState(false);
  const [coastPaintedAttempt, setCoastPaintedAttempt] = useState<number>();
  const coastPainted = coastPaintedAttempt === mapAttempt;
  const markCoastPainted = useCallback(
    () => setCoastPaintedAttempt(mapAttempt),
    [mapAttempt],
  );
  const showSatellite = launching ? openingSurface === "satellite" : ready;
  const { online } = startup;
  const [viewport, setViewport] = useState<LayoutRectangle>();
  const [initial, setInitial] = useState<{
    camera: MapCamera;
    inset: { top: number; bottom: number; left: number; right: number };
  }>();
  const renderedAttempt = useRef<number>(undefined);
  const { reduceMotion } = useAccessibilityPreferences();
  const lastView = useRef<MapState["properties"] | null>(null);
  const previousView = useRef<MapState["properties"] | null>(null);
  const selected = areas.find((area) => area.slug === selectedArea);
  const longitude = selected?.coords[0];
  const latitude = selected?.coords[1];
  if (!initial && viewport?.width && viewport.height && visible) {
    const inset = {
      top: Math.min(overlayTop + spacing.lg, viewport.height * 0.25),
      bottom: spacing.xl,
      left: spacing.page,
      right: spacing.page,
    };
    setInitial({ camera: overviewCamera(viewport, inset), inset });
  }

  // Preparing and rasterizing the coastline competes with the satellite
  // renderer. Draw it only when the live map needs a fallback.
  useEffect(() => {
    if (!launching || !initial || openingSurface || !visible || !online) return;
    const timeout = setTimeout(
      () => setAllowStartupCoast(true),
      startupMapBudget,
    );
    return () => clearTimeout(timeout);
  }, [initial, launching, online, openingSurface, visible]);

  // Keep the first painted backdrop stable through the entire dissolve.
  if (launching && visible && !openingSurface && (ready || coastPainted)) {
    setOpeningSurface(ready ? "satellite" : "coast");
  }

  useEffect(() => {
    if (!launching || !openingSurface || !visible) return;
    let paintedFrame: number | undefined;
    const commitFrame = requestAnimationFrame(() => {
      paintedFrame = requestAnimationFrame(onSurfaceReady);
    });
    return () => {
      cancelAnimationFrame(commitFrame);
      if (paintedFrame !== undefined) cancelAnimationFrame(paintedFrame);
    };
  }, [launching, onSurfaceReady, openingSurface, visible]);

  useEffect(() => {
    if (showSatellite) onReady();
  }, [onReady, showSatellite]);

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
    camera.current.setCamera({
      centerCoordinate: [longitude, latitude],
      zoomLevel: areaZoom,
      pitch: duration ? 24 : 0,
      heading: duration ? 24 : 0,
      padding: {
        paddingTop: 0,
        paddingBottom: 0,
        paddingLeft: 0,
        paddingRight: 0,
      },
      animationMode: "flyTo",
      animationDuration: duration,
    });
    // The sheet starts moving while the map is still flying to the area.
    const reveal = setTimeout(
      () => onAreaReveal(selectedArea),
      duration ? sheetRevealDelay : 0,
    );
    return () => clearTimeout(reveal);
  }, [
    latitude,
    longitude,
    onAreaReveal,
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
  const showCoast =
    coastPainted ||
    openingSurface === "coast" ||
    (launching ? !openingSurface && (!online || allowStartupCoast) : !ready);
  const animate = reduceMotion === false;
  const animateMarkerEntry =
    animate && !launching && openingSurface !== "satellite";
  const showMarkers = ready || launching;
  const transition = (delay = 0) => ({
    duration: animateMarkerEntry ? loadingMotion.markerReveal : 0,
    delay: animateMarkerEntry ? delay : 0,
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
            circleRadius: ["case", ["get", "selected"], 12, 8],
            circleColor: [
              "case",
              ["get", "selected"],
              brand.explorerPlus,
              brand.mapPin,
            ],
            circleStrokeColor: brand.photoPanel,
            circleStrokeWidth: 2,
            circleStrokeOpacity: showMarkers ? 1 : 0,
            circleStrokeOpacityTransition: transition(delay),
            circleRadiusTransition: {
              duration: animate ? loadingMotion.markerReveal : 0,
              delay: 0,
            },
            circleOpacity: showMarkers ? 1 : 0,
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
            circleOpacity: showMarkers ? 1 : 0,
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
        textOpacity: showMarkers ? 1 : 0,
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
        textOpacity: showMarkers ? 1 : 0,
        textOpacityTransition: transition(loadingMotion.markerStagger * 2),
        textVariableAnchor: ["right", "left", "bottom", "top"],
      }}
    />,
  ];
  return (
    <View
      onLayout={({ nativeEvent: { layout } }) =>
        setViewport((previous) =>
          previous?.width === layout.width && previous.height === layout.height
            ? previous
            : layout,
        )
      }
      style={{ flex: 1, backgroundColor: brand.mapOcean }}
    >
      {initial && viewport && (
        <>
          <View
            style={{ flex: 1 }}
            // Reuse the settled map layer while the launch cover is fading.
            renderToHardwareTextureAndroid={launching && showSatellite}
          >
            <MapView
              key={mapAttempt}
              style={{ flex: 1 }}
              surfaceView={false}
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
              onMapLoadingError={(error) => {
                if (
                  renderedAttempt.current !== mapAttempt &&
                  error?.type === "style"
                )
                  onUnavailable({ kind: "tiles" });
              }}
              onMapIdle={({ properties }) => {
                lastView.current = properties;
                // The idle frame includes the final camera, tiles and pin labels.
                if (
                  renderedAttempt.current !== mapAttempt &&
                  Math.abs(properties.zoom - initial.camera.zoom) < 0.05
                ) {
                  renderedAttempt.current = mapAttempt;
                  setReadyAttempt(mapAttempt);
                  onUnavailable();
                }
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
          </View>
          {showCoast && (
            <PalawanMapPlaceholder
              key={mapAttempt}
              camera={initial.camera}
              view={viewport}
              inset={initial.inset}
              revealed={showSatellite}
              immediately={launching && showSatellite}
              visible={visible}
              motion={animate && online && !launching}
              onSurfaceReady={markCoastPainted}
            />
          )}
        </>
      )}
    </View>
  );
}
