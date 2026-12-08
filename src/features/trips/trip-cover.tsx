import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import type { TripSummary } from "@/lib/api/trips";
import { isTripPhotoSource, TripPhoto } from "./trip-photo";

function CoverFrame({
  source,
  label,
  incoming,
  progress,
  current,
  report,
  size,
  aspectRatio,
}: {
  source: string;
  label: string;
  incoming: boolean;
  progress: SharedValue<number>;
  current: number;
  report: (source: string, ready: boolean) => void;
  size: number;
  aspectRatio: number;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: incoming ? Math.max(0, Math.min(1, progress.get() - current)) : 1,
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
  tick,
  size = 68,
  aspectRatio = 1,
}: {
  trip: TripSummary;
  animate: boolean;
  tick: number;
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
  const progress = useSharedValue(0);
  const source = images[current % images.length];
  const upcoming =
    animate && images.length > 1
      ? images[(current + 1) % images.length]
      : undefined;
  const nextReady = !!upcoming && decoded.has(upcoming);
  const lastTick = useRef(tick);
  const showNext = useCallback(
    () => setCurrent((index) => index + 1),
    [setCurrent],
  );
  useEffect(() => {
    if (lastTick.current === tick) return;
    lastTick.current = tick;
    if (!upcoming || !nextReady) return;
    progress.set(current);
    progress.set(
      withTiming(
        current + 1,
        {
          duration: 450,
          easing: Easing.inOut(Easing.cubic),
        },
        (finished) => {
          if (finished) scheduleOnRN(showNext);
        },
      ),
    );
    return () => {
      cancelAnimation(progress);
      progress.set(current);
    };
  }, [current, nextReady, progress, showNext, tick, upcoming]);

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
              progress={progress}
              current={current}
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
