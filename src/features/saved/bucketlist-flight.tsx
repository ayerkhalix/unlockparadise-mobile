import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type PropsWithChildren,
  type RefObject,
} from "react";
import { Image } from "expo-image";
import {
  AccessibilityInfo,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";

type Point = { x: number; y: number };
type Flight = { id: number; from: Point; to: Point; lands: boolean };
type ViewRef = ComponentRef<typeof View>;
type FlightControls = {
  target: RefObject<ViewRef | null>;
  setTargetVisible: (visible: boolean) => void;
  pulse: SharedValue<number>;
  play: (point: Point) => void;
};

const FlightContext = createContext<FlightControls | null>(null);

function PaperPlane({
  flight,
  onFinish,
}: {
  flight: Flight;
  onFinish: (id: number) => void;
}) {
  const { id, from, to, lands } = flight;
  const progress = useSharedValue(0);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lift = lands
    ? Math.min(160, Math.max(40, Math.hypot(dx, dy) * 0.3))
    : 30;
  const first = { x: from.x + dx * 0.18, y: Math.max(22, from.y - lift) };
  const second = { x: to.x - dx * 0.25, y: Math.max(22, to.y - lift * 0.8) };
  const style = useAnimatedStyle(() => {
    const t = progress.get();
    const u = 1 - t;
    const x =
      u ** 3 * from.x +
      3 * u ** 2 * t * first.x +
      3 * u * t ** 2 * second.x +
      t ** 3 * to.x;
    const y =
      u ** 3 * from.y +
      3 * u ** 2 * t * first.y +
      3 * u * t ** 2 * second.y +
      t ** 3 * to.y;
    const vx =
      u ** 2 * (first.x - from.x) +
      2 * u * t * (second.x - first.x) +
      t ** 2 * (to.x - second.x);
    const vy =
      u ** 2 * (first.y - from.y) +
      2 * u * t * (second.y - first.y) +
      t ** 2 * (to.y - second.y);
    return {
      opacity: Math.min(1, (1 - t) * 8),
      transform: [
        { translateX: x - 20 },
        { translateY: y - 16 },
        { rotate: `${Math.atan2(vy, vx)}rad` },
        { scale: 1 - (lands ? 0.76 : 0.25) * t },
      ],
    };
  });
  useEffect(() => {
    progress.set(
      withTiming(
        1,
        { duration: lands ? 700 : 285, reduceMotion: ReduceMotion.System },
        (finished) => {
          if (finished) scheduleOnRN(onFinish, id);
        },
      ),
    );
  }, [id, lands, onFinish, progress]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", top: 0, left: 0 }, style]}
    >
      <Image
        source={require("../../../assets/brand/bucketlist-plane.svg")}
        style={{ width: 40, height: 32 }}
        accessible={false}
      />
    </Animated.View>
  );
}

export function BucketlistFlightProvider({ children }: PropsWithChildren) {
  const overlay = useRef<ViewRef>(null);
  const target = useRef<ViewRef>(null);
  const targetVisible = useRef(false);
  const setTargetVisible = useCallback((visible: boolean) => {
    targetVisible.current = visible;
  }, []);
  const sequence = useRef(0);
  const landed = useRef(false);
  const [flight, setFlight] = useState<Flight>();
  const pulse = useSharedValue(1);
  const { reduceMotion, screenReader } = useAccessibilityPreferences();
  const { width, height } = useWindowDimensions();
  const finish = useCallback(
    (id: number) => {
      if (id !== sequence.current) return;
      setFlight(undefined);
      if (landed.current && targetVisible.current)
        pulse.set(
          withSequence(
            withTiming(1.13, {
              duration: 100,
              reduceMotion: ReduceMotion.System,
            }),
            withTiming(1, { duration: 175, reduceMotion: ReduceMotion.System }),
          ),
        );
    },
    [pulse],
  );
  const play = useCallback(
    (from: Point) => {
      if (screenReader)
        AccessibilityInfo.announceForAccessibility("Added to Bucketlist.");
      if (reduceMotion !== false || screenReader || from.x <= 0 || from.y <= 0)
        return;
      const id = ++sequence.current;
      const show = (to: Point, lands: boolean) => {
        if (sequence.current !== id) return;
        landed.current = lands;
        setFlight({ id, from, to, lands });
      };
      const local = () =>
        show(
          {
            x: Math.min(width - 18, from.x + 16),
            y: Math.max(20, from.y - 30),
          },
          false,
        );
      const tab = targetVisible.current ? target.current : null;
      const canvas = overlay.current;
      if (!tab || !canvas) {
        local();
        return;
      }
      canvas.measureInWindow((left, top) => {
        tab.measureInWindow((x, y, targetWidth, targetHeight) => {
          const to = {
            x: x - left + targetWidth / 2,
            y: y - top + targetHeight / 2,
          };
          if (
            !targetVisible.current ||
            targetWidth < 1 ||
            targetHeight < 1 ||
            to.x <= 0 ||
            to.x > width ||
            to.y <= 0 ||
            to.y > height
          ) {
            local();
          } else show(to, true);
        });
      });
    },
    [height, reduceMotion, screenReader, width],
  );
  const controls = useMemo(
    () => ({ target, setTargetVisible, pulse, play }),
    [play, pulse, setTargetVisible],
  );
  return (
    <FlightContext value={controls}>
      <View style={{ flex: 1 }}>
        {children}
        <View
          ref={overlay}
          collapsable={false}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={StyleSheet.absoluteFill}
        >
          {flight && (
            <PaperPlane key={flight.id} flight={flight} onFinish={finish} />
          )}
        </View>
      </View>
    </FlightContext>
  );
}

export function useBucketlistFlight() {
  const controls = use(FlightContext);
  if (!controls) throw new Error("BucketlistFlightProvider is required.");
  return controls;
}
