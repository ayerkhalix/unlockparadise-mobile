import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import type { TripSummary } from "@/lib/api/trips";
import { isTripPhotoSource, TripPhoto } from "./trip-photo";

function CoverFrame({
  source,
  label,
  incoming,
  opacity,
  report,
  size,
  aspectRatio,
}: {
  source: string;
  label: string;
  incoming: boolean;
  opacity: SharedValue<number>;
  report: (source: string, ready: boolean) => void;
  size: number;
  aspectRatio: number;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: incoming ? opacity.value : 1,
  }));
  useEffect(() => () => report(source, false), [report, source]);
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { zIndex: incoming ? 1 : 0 }, style]}
    >
      <TripPhoto
        source={source}
        size={size}
        aspectRatio={aspectRatio}
        label={label}
        priority={incoming ? "low" : "normal"}
        onDisplay={() => report(source, true)}
        fallbackIcon="trips"
      />
    </Animated.View>
  );
}

export function TripCover({
  trip,
  animate,
  size = 68,
  aspectRatio = 1,
}: {
  trip: TripSummary;
  animate: boolean;
  size?: number;
  aspectRatio?: number;
}) {
  const unique = new Map<string, string>();
  for (const source of [
    ...(trip.images ?? []),
    ...(trip.image ? [trip.image] : []),
  ]) {
    const path = source.split("?")[0];
    if (isTripPhotoSource(source) && !unique.has(path))
      unique.set(path, source);
  }
  const images = [...unique.values()];
  const [current, setCurrent] = useState(0);
  const [decoded, setDecoded] = useState<Set<string>>(() => new Set());
  const report = useCallback((source: string, ready: boolean) => {
    setDecoded((frames) => {
      if (frames.has(source) === ready) return frames;
      const next = new Set(frames);
      if (ready) next.add(source);
      else next.delete(source);
      return next;
    });
  }, []);
  const opacity = useSharedValue(0);
  const source = images[current % images.length];
  const upcoming =
    animate && images.length > 1
      ? images[(current + 1) % images.length]
      : undefined;
  const nextReady = !!upcoming && decoded.has(upcoming);
  useEffect(() => {
    if (!upcoming || !nextReady) return;
    let complete: ReturnType<typeof setTimeout>;
    const timer = setTimeout(() => {
      opacity.set(withTiming(1, { duration: 450 }));
      complete = setTimeout(() => setCurrent((index) => index + 1), 450);
    }, 1550);
    return () => {
      clearTimeout(timer);
      clearTimeout(complete);
      cancelAnimation(opacity);
      opacity.set(0);
    };
  }, [nextReady, opacity, upcoming]);

  if (!source) return null;
  return (
    <View
      style={{ width: size, height: size / aspectRatio }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {[source, upcoming].map(
        (frame) =>
          frame && (
            <CoverFrame
              key={frame}
              source={frame}
              label={trip.title}
              opacity={opacity}
              incoming={frame === upcoming}
              report={report}
              size={size}
              aspectRatio={aspectRatio}
            />
          ),
      )}
    </View>
  );
}
