import { useCallback, type ReactNode } from "react";
import { Platform, ScrollView, View } from "react-native";
import {
  GestureDetector,
  Pressable,
  useNativeGesture,
  usePanGesture,
  type NativeGesture,
} from "react-native-gesture-handler";
import Animated, {
  ReduceMotion,
  measure,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useScrollOffset,
  useSharedValue,
  withSpring,
  withTiming,
  type AnimatedRef,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";
import { Icon } from "@/components/icon";
import type { TripStop } from "@/lib/api/trips";
import { useInputReveal } from "@/lib/use-input-reveal";
import { radius, spacing, useAppTheme } from "@/theme";
import { dragPosition, stopLandingOffset, type StopFrame } from "./stop-order";

const settle = { duration: 180, reduceMotion: ReduceMotion.System };
const shift = {
  stiffness: 350,
  damping: 34,
  reduceMotion: ReduceMotion.System,
};
const supportsEdgeScroll = Platform.OS !== "web";

type DragState = {
  from: SharedValue<number>;
  to: SharedValue<number>;
  held: SharedValue<boolean>;
  offset: SharedValue<number>;
  frames: SharedValue<StopFrame[]>;
};

function SortableRow({
  children,
  index,
  title,
  disabled,
  scrollGesture,
  drag,
  record,
  start,
  update,
  finish,
  onActions,
}: {
  children: (grip: ReactNode) => ReactNode;
  index: number;
  title: string;
  disabled: boolean;
  scrollGesture: NativeGesture;
  drag: DragState;
  record: (frame: StopFrame) => void;
  start: (index: number, y: number) => void;
  update: (y: number) => void;
  finish: (cancelled: boolean) => void;
  onActions: () => void;
}) {
  const { colors } = useAppTheme();
  const { from, to, held, offset, frames } = drag;
  const pan = usePanGesture({
    enabled: !disabled,
    block: scrollGesture,
    activateAfterLongPress: 240,
    maxPointers: 1,
    onActivate: ({ absoluteY }) => start(index, absoluteY),
    onUpdate: ({ absoluteY }) => {
      if (held.get() && from.get() === index) update(absoluteY);
    },
    onDeactivate: ({ canceled }) => {
      if (held.get() && from.get() === index) finish(canceled);
    },
  });
  const neighborOffset = useDerivedValue(() => {
    const source = from.get();
    const target = to.get();
    const height = frames.get()[source]?.height ?? 0;
    const movesUp = index > source && index <= target;
    const movesDown = index < source && index >= target;
    return withSpring(movesUp ? -height : movesDown ? height : 0, shift);
  });
  const lift = useDerivedValue(() =>
    withTiming(from.get() === index && held.get() ? 1.015 : 1, settle),
  );
  const moving = useAnimatedStyle(() => {
    const active = from.get() === index;
    return {
      zIndex: active ? 1 : 0,
      transform: [
        { translateY: active ? offset.get() : neighborOffset.get() },
        { scale: lift.get() },
      ],
    };
  });

  return (
    <Animated.View
      onLayout={({ nativeEvent: { layout } }) => {
        // Use the row’s position in the list, outside the detector’s native view.
        record({ y: layout.y, height: layout.height });
      }}
      style={[{ paddingBottom: spacing.sm }, moving]}
    >
      <GestureDetector gesture={pan} touchAction="pan-y">
        {children(
          <Pressable
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={"Reorder " + title}
            accessibilityHint="Hold and drag to reorder. Tap for move options."
            onPress={onActions}
            style={({ pressed }) => ({
              width: 44,
              height: 44,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: radius.control,
              backgroundColor: pressed ? colors.raised : "transparent",
              opacity: disabled ? 0.45 : 1,
            })}
          >
            <Icon name="grip" size={20} color={colors.accent} />
          </Pressable>,
        )}
      </GestureDetector>
    </Animated.View>
  );
}

function SortableStops({
  stops,
  disabled,
  scrollGesture,
  scrollRef,
  limit,
  onReorder,
  onActions,
  renderStop,
}: {
  stops: TripStop[];
  disabled: boolean;
  scrollGesture: NativeGesture;
  scrollRef: AnimatedRef<ScrollView>;
  limit: SharedValue<number>;
  onReorder: (id: string, target: number) => Promise<boolean>;
  onActions: (id: string) => void;
  renderStop: (stop: TripStop, index: number, grip: ReactNode) => ReactNode;
}) {
  const scrollY = useScrollOffset(scrollRef);
  const from = useSharedValue(-1);
  const to = useSharedValue(-1);
  const held = useSharedValue(false);
  const offset = useSharedValue(0);
  const layouts = useSharedValue<StopFrame[]>([]);
  const frames = useSharedValue<StopFrame[]>([]);
  const pointer = useSharedValue(0);
  const origin = useSharedValue({ y: 0, scroll: 0 });
  const viewport = useSharedValue({ top: 0, bottom: 0 });
  const count = stops.length;

  function start(index: number, y: number) {
    "worklet";
    if (from.get() >= 0) return;
    const measured = layouts.get();
    for (let i = 0; i < count; i++) if (!measured[i]?.height) return;
    const bounds = supportsEdgeScroll ? measure(scrollRef) : null;
    viewport.set(
      bounds
        ? { top: bounds.pageY, bottom: bounds.pageY + bounds.height }
        : { top: 0, bottom: 0 },
    );
    origin.set({ y, scroll: scrollY.get() });
    pointer.set(y);
    frames.set(measured);
    from.set(index);
    to.set(index);
    held.set(true);
  }

  const position = useCallback(
    (y: number, scroll: number) => {
      "worklet";
      pointer.set(y);
      const start = origin.get();
      const next = dragPosition(
        frames.get(),
        from.get(),
        y - start.y + scroll - start.scroll,
      );
      offset.set(next.offset);
      if (next.target !== to.get()) to.set(next.target);
    },
    [frames, from, offset, origin, pointer, to],
  );

  function reset() {
    "worklet";
    to.set(from.get());
    offset.set(
      withTiming(0, settle, (finished) => {
        if (finished) from.set(-1);
      }),
    );
  }

  async function commit(index: number, target: number) {
    if (!(await onReorder(stops[index].id, target))) scheduleOnUI(reset);
  }

  function finish(cancelled: boolean) {
    "worklet";
    held.set(false);
    const source = from.get();
    const target = to.get();
    if (cancelled || target === source) {
      reset();
      return;
    }
    offset.set(
      withTiming(stopLandingOffset(frames.get(), source, target), settle),
    );
    scheduleOnRN(commit, source, target);
  }

  const edgeScroll = useFrameCallback(
    useCallback(
      ({ timeSincePreviousFrame }) => {
        "worklet";
        if (!held.get()) return;
        const { top, bottom } = viewport.get();
        if (!bottom) return;
        const edge = Math.min(72, (bottom - top) / 4);
        const y = pointer.get();
        const proximity =
          Math.min(1, Math.max(0, (y - (bottom - edge)) / edge)) -
          Math.min(1, Math.max(0, (top + edge - y) / edge));
        const scroll = scrollY.get();
        const next = Math.max(
          0,
          Math.min(
            limit.get(),
            scroll +
              proximity * 0.48 * Math.min(timeSincePreviousFrame ?? 16, 32),
          ),
        );
        if (next !== scroll) {
          scrollTo(scrollRef, 0, next, false);
          position(y, next);
        }
      },
      [held, limit, pointer, position, scrollRef, scrollY, viewport],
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
    () => supportsEdgeScroll && held.get(),
    (active, previous) => {
      if (active !== previous) scheduleOnRN(setEdgeScroll, active);
    },
  );

  return (
    <View>
      {stops.map((stop, index) => (
        <SortableRow
          key={stop.id}
          index={index}
          title={stop.place?.title ?? "destination"}
          disabled={disabled}
          scrollGesture={scrollGesture}
          drag={{ from, to, held, offset, frames }}
          record={(frame) =>
            layouts.modify((previous) => {
              "worklet";
              const next = [...previous];
              next[index] = frame;
              return next;
            })
          }
          start={start}
          update={(y) => {
            "worklet";
            position(y, scrollY.get());
          }}
          finish={finish}
          onActions={() => onActions(stop.id)}
        >
          {(grip) => renderStop(stop, index, grip)}
        </SortableRow>
      ))}
    </View>
  );
}

export function SortableStopDay({
  bottomInset,
  header,
  footer,
  revision,
  ...props
}: Omit<
  React.ComponentProps<typeof SortableStops>,
  "scrollRef" | "limit" | "scrollGesture"
> & {
  header: ReactNode;
  footer: ReactNode;
  revision: string;
  bottomInset: number;
}) {
  const ref = useAnimatedRef<ScrollView>();
  const keyboard = useInputReveal(ref);
  const gesture = useNativeGesture();
  const height = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const limit = useDerivedValue(() =>
    Math.max(0, contentHeight.get() - height.get()),
  );
  return (
    <GestureDetector gesture={gesture}>
      <Animated.ScrollView
        ref={ref}
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: spacing.page,
          paddingBottom: spacing.xl + bottomInset + keyboard.keyboardOverlap,
        }}
        {...keyboard.scrollProps}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        onLayout={(event) => {
          height.set(event.nativeEvent.layout.height);
          keyboard.scrollProps.onLayout();
        }}
        onContentSizeChange={(_, size) => {
          contentHeight.set(size);
          keyboard.scrollProps.onContentSizeChange();
        }}
      >
        {header}
        <SortableStops
          key={revision}
          {...props}
          scrollRef={ref}
          limit={limit}
          scrollGesture={gesture}
        />
        {footer}
      </Animated.ScrollView>
    </GestureDetector>
  );
}
