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
import { Pressable, Text, View, type LayoutRectangle } from "react-native";
import type { MapState } from "@rnmapbox/maps";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { LaunchInProgress } from "@/lib/startup/map-surface";
import type { MapCanvasProps } from "./map-canvas.types";
import { brand, loadingMotion, palette, spacing } from "@/theme";
import { bearingChange, overviewCamera, type MapCamera } from "./map-camera";
import { MapTabCompass, NorthResetHint } from "./map-tab-compass";
import { PalawanMapPlaceholder } from "./palawan-map-placeholder";
import { hasMapToken, NativeMap } from "./native-mapbox";

// The staging mobile map opens the sheet before the area flight lands.
const flightDuration = 1500;
const sheetRevealDelay = 800;
const startupMapBudget = 550;
type OpeningSurface = "coast" | "satellite";
const labelAbove = { x: 0.5, y: 1 };
const labelBelow = { x: 0.5, y: 0 };
const labelLeft = { x: 1, y: 0.5 };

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
  overlayBottom,
}: MapCanvasProps) {
  const camera =
    useRef<ComponentRef<typeof import("@rnmapbox/maps").Camera>>(null);
  const [readyAttempt, setReadyAttempt] = useState<number>();
  const ready = readyAttempt === mapAttempt;
  const launching = useContext(LaunchInProgress);
  const compass = useContext(MapTabCompass);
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
  const [initial, setInitial] = useState<MapCamera>();
  const renderedAttempt = useRef<number>(undefined);
  const { reduceMotion, screenReader } = useAccessibilityPreferences();
  const lastView = useRef<MapState["properties"] | null>(null);
  const previousView = useRef<MapState["properties"] | null>(null);
  const lastBearing = useRef<number>(undefined);
  const gestureBearing = useRef<number>(undefined);
  const rotated = useRef(false);
  const [showNorthHint, setShowNorthHint] = useState(false);
  const selected = areas.find((area) => area.slug === selectedArea);
  const longitude = selected?.coords[0];
  const areaZoom = selected?.zoom ?? 13;
  const latitude = selected?.coords[1];
  const updateBearing = useCallback(
    (heading: number) => {
      if (Number.isFinite(heading) && heading !== lastBearing.current) {
        lastBearing.current = heading;
        compass?.bearing.set(heading);
      }
    },
    [compass],
  );
  const onCameraChanged = useCallback(
    ({ properties, gestures }: MapState) => {
      const previous = lastBearing.current;
      const heading = properties.heading;
      updateBearing(heading);
      if (rotated.current) return;
      if (!gestures.isGestureActive || screenReader || overlayBottom > 0) {
        gestureBearing.current = undefined;
        return;
      }
      gestureBearing.current ??= previous ?? heading;
      if (bearingChange(gestureBearing.current, heading) >= 7) {
        rotated.current = true;
        setShowNorthHint(true);
      }
    },
    [overlayBottom, screenReader, updateBearing],
  );
  useEffect(() => {
    if (!compass || !ready || !visible || launching) return;
    return compass.registerNorthReset(() => {
      setShowNorthHint(false);
      camera.current?.setCamera({
        heading: 0,
        animationMode: reduceMotion === false ? "easeTo" : "moveTo",
        animationDuration: reduceMotion === false ? 300 : 0,
      });
    });
  }, [compass, launching, ready, reduceMotion, visible]);
  if (!initial && viewport?.width && viewport.height && visible) {
    setInitial(overviewCamera(viewport, areas));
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
    if (!NativeMap || !hasMapToken || !initial || !online || !visible || ready)
      return;
    const watchdog = setTimeout(() => {
      if (renderedAttempt.current !== mapAttempt)
        onUnavailable({ kind: "tiles" });
    }, 6500);
    return () => clearTimeout(watchdog);
  }, [initial, mapAttempt, onUnavailable, online, ready, visible]);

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
    areaZoom,
    onAreaReveal,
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
          name: area.name,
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
  const { MapView, Camera, ShapeSource, CircleLayer, MarkerView } = NativeMap;
  const ornamentBottom = overlayBottom + spacing.sm;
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
                bottom: ornamentBottom,
                left: spacing.md,
              }}
              attributionEnabled
              attributionPosition={{
                bottom: ornamentBottom,
                left: spacing.md + 88,
              }}
              tintColor={brand.photoPanel}
              scaleBarEnabled={false}
              compassEnabled={false}
              onCameraChanged={
                ready && !launching && visible ? onCameraChanged : undefined
              }
              onMapLoadingError={(error) => {
                if (
                  renderedAttempt.current !== mapAttempt &&
                  error?.type === "style"
                )
                  onUnavailable({ kind: "tiles" });
              }}
              onMapIdle={({ properties }) => {
                updateBearing(properties.heading);
                lastView.current = properties;
                // The idle frame includes the final camera, tiles and pin labels.
                if (renderedAttempt.current !== mapAttempt) {
                  renderedAttempt.current = mapAttempt;
                  setReadyAttempt(mapAttempt);
                  onUnavailable();
                }
              }}
            >
              <Camera
                ref={camera}
                defaultSettings={{
                  centerCoordinate: initial.center,
                  zoomLevel: initial.zoom,
                  heading: initial.bearing,
                  pitch: initial.pitch,
                }}
              />
              <ShapeSource
                id="public-areas"
                shape={shape}
                hitbox={{ width: 48, height: 48 }}
                onPress={(event) => {
                  // Two neighboring markers can both fall in the 48dp hit box.
                  const { longitude: x, latitude: y } = event.coordinates;
                  let nearest = Infinity;
                  let slug: unknown = event.features[0]?.properties?.slug;
                  for (const feature of event.features) {
                    if (feature.geometry.type !== "Point") continue;
                    const [lng, lat] = feature.geometry.coordinates;
                    const distance = Math.hypot(x - lng, y - lat);
                    if (distance < nearest) {
                      nearest = distance;
                      slug = feature.properties?.slug;
                    }
                  }
                  if (ready && typeof slug === "string") onSelectArea(slug);
                }}
              >
                {markerLayers}
              </ShapeSource>
              {ready &&
                areas.map((area) => {
                  const left =
                    area.slug === "puerto-princesa" || area.slug === "busuanga";
                  const below =
                    area.slug === "ppc-south" || area.slug === "coron";
                  const name = area.name;
                  return (
                    <MarkerView
                      key={area.slug}
                      coordinate={area.coords}
                      allowOverlap
                      anchor={
                        left ? labelLeft : below ? labelBelow : labelAbove
                      }
                    >
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Explore ${name}`}
                        onPress={() => onSelectArea(area.slug)}
                        style={{
                          paddingRight: left ? 16 : 0,
                          paddingTop: below ? 15 : 0,
                          paddingBottom: !left && !below ? 15 : 0,
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          maxFontSizeMultiplier={1.25}
                          style={{
                            color: palette.dark.text,
                            fontSize: 13,
                            textShadowColor: palette.dark.background,
                            textShadowOffset: { width: 0, height: 1 },
                            textShadowRadius: 3,
                          }}
                        >
                          {name}
                        </Text>
                      </Pressable>
                    </MarkerView>
                  );
                })}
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
              camera={initial}
              view={viewport}
              revealed={showSatellite}
              immediately={launching && showSatellite}
              visible={visible}
              motion={animate && online && !launching}
              onSurfaceReady={markCoastPainted}
            />
          )}
        </>
      )}
      {showNorthHint && visible && !screenReader && overlayBottom === 0 && (
        <NorthResetHint />
      )}
    </View>
  );
}
