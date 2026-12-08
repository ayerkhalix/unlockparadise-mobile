import { useEffect, useMemo, useState } from "react";
import { Image } from "expo-image";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { brand, loadingMotion } from "@/theme";
import land from "../../../assets/geo/palawan-land.json";
import { canProjectCoast, mapProjection } from "./map-camera";

type Projection = Parameters<typeof mapProjection>;
const base64 =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function encodeSvg(svg: string) {
  // The path contains ASCII only. Expo Image's Android data URI decoder uses base64.
  let encoded = "";
  for (let i = 0; i < svg.length; i += 3) {
    const a = svg.charCodeAt(i);
    const b = svg.charCodeAt(i + 1) || 0;
    const c = svg.charCodeAt(i + 2) || 0;
    encoded +=
      base64[a >> 2] +
      base64[((a & 3) << 4) | (b >> 4)] +
      (i + 1 < svg.length ? base64[((b & 15) << 2) | (c >> 6)] : "=") +
      (i + 2 < svg.length ? base64[c & 63] : "=");
  }
  return encoded;
}

export function PalawanMapPlaceholder({
  camera,
  view,
  inset,
  revealed,
  immediately,
  visible,
  motion,
  onSurfaceReady,
}: {
  camera: Projection[0];
  view: Projection[1];
  inset: Projection[2];
  revealed: boolean;
  immediately: boolean;
  visible: boolean;
  motion: boolean;
  onSurfaceReady: () => void;
}) {
  const [retired, setRetired] = useState(false);
  const fade = useSharedValue(1);
  const landOpacity = useSharedValue(1);
  const drawing = useMemo(() => {
    if (retired || !canProjectCoast(camera, view)) return undefined;
    const point = mapProjection(camera, view, inset);
    const paths = (land as number[][][][])
      .flatMap((polygon) =>
        polygon.map(
          (ring) =>
            ring
              .map(([lng, lat], index) => {
                const [x, y] = point(lng, lat);
                return (
                  (index === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1)
                );
              })
              .join("") + "Z",
        ),
      )
      .join("");
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      view.width +
      '" height="' +
      view.height +
      '" viewBox="0 0 ' +
      view.width +
      " " +
      view.height +
      '"><path fill="' +
      brand.mapPin +
      '" fill-rule="evenodd" d="' +
      paths +
      '"/></svg>';
    return { uri: "data:image/svg+xml;base64," + encodeSvg(svg) };
  }, [camera, inset, retired, view]);

  useEffect(() => {
    if (!revealed || retired) return;
    if (immediately) {
      const frame = requestAnimationFrame(() => setRetired(true));
      return () => cancelAnimationFrame(frame);
    }
    fade.set(
      withTiming(
        0,
        {
          duration: motion
            ? loadingMotion.mapReveal
            : loadingMotion.contentFade,
          easing: Easing.out(Easing.cubic),
          reduceMotion: ReduceMotion.Never,
        },
        (finished) => {
          if (finished) scheduleOnRN(setRetired, true);
        },
      ),
    );
    return () => cancelAnimation(fade);
  }, [fade, immediately, motion, retired, revealed]);
  useEffect(() => {
    if (!motion || !visible || revealed || !drawing) return;
    landOpacity.set(
      withRepeat(
        withTiming(0.84, {
          duration: loadingMotion.mapBreath,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      ),
    );
    return () => cancelAnimation(landOpacity);
  }, [drawing, landOpacity, motion, revealed, visible]);
  const layer = useAnimatedStyle(() => ({ opacity: fade.get() }));
  const breath = useAnimatedStyle(() => ({
    opacity: motion ? landOpacity.get() : 1,
  }));

  if (retired || immediately) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      onLayout={drawing ? undefined : onSurfaceReady}
      importantForAccessibility="no-hide-descendants"
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: brand.mapOcean },
        layer,
      ]}
    >
      {drawing && (
        <Animated.View style={[StyleSheet.absoluteFill, breath]}>
          <Image
            source={drawing}
            style={StyleSheet.absoluteFill}
            contentFit="fill"
            cachePolicy="memory"
            onDisplay={onSurfaceReady}
            onError={onSurfaceReady}
          />
        </Animated.View>
      )}
    </Animated.View>
  );
}
