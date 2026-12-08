import { useCallback, type ReactNode } from "react";
import { Platform, ScrollView, View, useWindowDimensions } from "react-native";
import {
  GestureDetector,
  useNativeGesture,
  usePanGesture,
  type NativeGesture,
} from "react-native-gesture-handler";
import Animated, {
  measure,
  ReduceMotion,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useScrollOffset,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";
import { spacing } from "@/theme";

const spring = {
  stiffness: 350,
  damping: 34,
  reduceMotion: ReduceMotion.System,
};
const canAutoScroll = Platform.OS !== "web";
type Drag = {
  from: SharedValue<number>;
  target: SharedValue<number>;
  offset: SharedValue<number>;
};

function SortableDay({
  children,
  index,
  stride,
  disabled,
  native,
  drag,
  start,
  update,
  finish,
}: {
  children: ReactNode;
  index: number;
  stride: number;
  disabled: boolean;
  native: NativeGesture;
  drag: Drag;
  start: (index: number, x: number) => void;
  update: (x: number) => void;
  finish: (cancelled: boolean) => void;
}) {
  const { from, target, offset } = drag;
  const pan = usePanGesture({
    enabled: !disabled,
    activateAfterLongPress: 260,
    maxPointers: 1,
    block: native,
    onActivate: ({ absoluteX }) => start(index, absoluteX),
    onUpdate: ({ absoluteX }) => {
      if (from.get() === index) update(absoluteX);
    },
    onDeactivate: ({ canceled }) => {
      if (from.get() === index) finish(canceled);
    },
  });
  const neighborShift = useDerivedValue(() => {
    const source = from.get();
    const destination = target.get();
    const shift =
      source < 0
        ? 0
        : index > source && index <= destination
          ? -stride
          : index < source && index >= destination
            ? stride
            : 0;
    return withSpring(shift, spring);
  });
  const lift = useDerivedValue(() =>
    withSpring(from.get() === index ? 1.04 : 1, spring),
  );
  const moving = useAnimatedStyle(() => {
    const selected = from.get() === index;
    return {
      zIndex: selected ? 1 : 0,
      transform: [
        { translateX: selected ? offset.get() : neighborShift.get() },
        { scale: lift.get() },
      ],
    };
  });
  return (
    <GestureDetector gesture={pan} touchAction="pan-x">
      <Animated.View style={[{ width: stride - spacing.sm }, moving]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

export function SortableDays({
  ids,
  footer,
  renderDay,
  onHold,
  onReorder,
  disabled,
}: {
  ids: string[];
  footer: ReactNode;
  renderDay: (id: string) => ReactNode;
  onHold: (id: string) => void;
  onReorder: (id: string, target: number) => Promise<boolean>;
  disabled: boolean;
}) {
  const { fontScale } = useWindowDimensions();
  const stride = 96 * Math.min(fontScale, 2) + spacing.sm;
  const ref = useAnimatedRef<ScrollView>();
  const native = useNativeGesture();
  const scroll = useScrollOffset(ref);
  const from = useSharedValue(-1);
  const target = useSharedValue(-1);
  const offset = useSharedValue(0);
  const dragging = useSharedValue(false);
  const startX = useSharedValue(0);
  const startScroll = useSharedValue(0);
  const pointer = useSharedValue(0);
  const edge = useSharedValue({ left: 0, right: 0, limit: 0 });
  const contentWidth = useSharedValue(0);
  const count = ids.length;

  const position = useCallback(
    (x: number, scrollX: number) => {
      "worklet";
      pointer.set(x);
      const source = from.get();
      const translation = x - startX.get() + scrollX - startScroll.get();
      const clamped = Math.max(
        -source * stride,
        Math.min((count - source - 1) * stride, translation),
      );
      offset.set(clamped);
      const next = source + Math.round(clamped / stride);
      if (next !== target.get()) target.set(next);
    },
    [count, from, offset, pointer, startScroll, startX, stride, target],
  );

  function hold(index: number) {
    onHold(ids[index]);
  }
  function start(index: number, x: number) {
    "worklet";
    if (from.get() >= 0) return;
    const bounds = canAutoScroll ? measure(ref) : null;
    edge.set(
      bounds
        ? {
            left: bounds.pageX,
            right: bounds.pageX + bounds.width,
            limit: Math.max(0, contentWidth.get() - bounds.width),
          }
        : { left: 0, right: 0, limit: 0 },
    );
    from.set(index);
    target.set(index);
    pointer.set(x);
    startX.set(x);
    startScroll.set(scroll.get());
    dragging.set(true);
    scheduleOnRN(hold, index);
  }
  function reset() {
    "worklet";
    target.set(from.get());
    offset.set(
      withSpring(0, spring, (finished) => {
        if (finished) from.set(-1);
      }),
    );
  }
  async function commit(index: number, next: number) {
    if (!(await onReorder(ids[index], next))) scheduleOnUI(reset);
  }
  function finish(cancelled: boolean) {
    "worklet";
    dragging.set(false);
    if (cancelled || target.get() === from.get()) {
      reset();
      return;
    }
    offset.set(withSpring((target.get() - from.get()) * stride, spring));
    scheduleOnRN(commit, from.get(), target.get());
  }
  const edgeScroll = useFrameCallback(
    useCallback(
      ({ timeSincePreviousFrame }) => {
        "worklet";
        if (!dragging.get()) return;
        const { left, right, limit } = edge.get();
        if (!limit) return;
        const margin = Math.min(56, (right - left) / 4);
        const x = pointer.get();
        const speed =
          Math.min(1, Math.max(0, (x - right + margin) / margin)) -
          Math.min(1, Math.max(0, (left + margin - x) / margin));
        const previous = scroll.get();
        const next = Math.max(
          0,
          Math.min(
            limit,
            previous +
              speed * 0.42 * Math.min(timeSincePreviousFrame ?? 16, 32),
          ),
        );
        if (next !== previous) {
          scrollTo(ref, next, 0, false);
          position(x, next);
        }
      },
      [dragging, edge, pointer, position, ref, scroll],
    ),
    false,
  );
  const setEdgeScroll = useCallback(
    (active: boolean) => {
      edgeScroll.setActive(active);
    },
    [edgeScroll],
  );
  useAnimatedReaction(
    () => canAutoScroll && dragging.get(),
    (active, previous) => {
      if (active !== previous) scheduleOnRN(setEdgeScroll, active);
    },
  );

  return (
    <GestureDetector gesture={native}>
      <Animated.ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onContentSizeChange={(width) => contentWidth.set(width)}
      >
        <View
          accessibilityRole="tablist"
          style={{ flexDirection: "row", gap: spacing.sm }}
        >
          {ids.map((id, index) => (
            <SortableDay
              key={id}
              index={index}
              stride={stride}
              disabled={disabled}
              native={native}
              drag={{ from, target, offset }}
              start={start}
              update={(x) => {
                "worklet";
                position(x, scroll.get());
              }}
              finish={finish}
            >
              {renderDay(id)}
            </SortableDay>
          ))}
          {footer}
        </View>
      </Animated.ScrollView>
    </GestureDetector>
  );
}
