import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import {
  Gesture,
  GestureDetector,
  Pressable,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { motion, radius, useAppTheme } from "@/theme";
import { nearestSheetStop, sheetStops } from "./sheet-geometry";

export type SheetControl = { snapTo: (index: number) => void };
export type SheetScroll = {
  gesture: ReturnType<typeof Gesture.Native>;
  enabled: boolean;
  onScroll: ReturnType<typeof useAnimatedScrollHandler>;
};

export function SnapSheet({
  ref,
  height,
  top,
  collapsed,
  middle,
  initial = 1,
  header,
  children,
  footer,
  scroll = true,
  scrollAtMiddle = false,
  slideIn = false,
  dragFromContent = true,
  label,
  onChange,
  onDismiss,
  handleColor,
  scrollKey,
  scrollRef,
  renderScroll,
  contentPaddingBottom = 32,
  onScrollLayout,
}: {
  ref?: Ref<SheetControl>;
  height: number;
  top: number;
  collapsed: number;
  middle: number;
  initial?: number;
  header?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  scrollAtMiddle?: boolean;
  slideIn?: boolean;
  dragFromContent?: boolean;
  label: string;
  onChange?: (index: number) => void;
  onDismiss?: () => void;
  handleColor?: string;
  scrollKey?: string;
  scrollRef?: Ref<ComponentRef<typeof Animated.ScrollView>>;
  renderScroll?: (body: SheetScroll) => ReactNode;
  contentPaddingBottom?: number;
  onScrollLayout?: (event: LayoutChangeEvent) => void;
}) {
  const { colors } = useAppTheme();
  const stops = sheetStops(height, top, collapsed, middle);
  const [index, setIndex] = useState(initial);
  const position = useSharedValue(slideIn ? height : stops[initial]);
  const start = useSharedValue(stops[initial]);
  const offset = useSharedValue(0);
  const moved = useSharedValue(false);
  const headerEnd = useSharedValue(84);
  const fromContent = useSharedValue(false);
  const pullFromScrollTop = useSharedValue(false);
  const canScroll =
    (scroll || Boolean(renderScroll)) &&
    (index === 0 || (scrollAtMiddle && index === 1));
  const scrollOwnsDrag = Boolean(renderScroll);
  const spring = { ...motion.sheet, reduceMotion: ReduceMotion.System };
  const onScroll = useAnimatedScrollHandler((event) => {
    offset.set(event.contentOffset.y);
  });
  useEffect(() => {
    offset.set(0);
  }, [offset, scrollKey]);
  const commit = (next: number) => {
    setIndex(next);
    onChange?.(next);
  };
  const snapTo = (next: number) => {
    const target = Math.max(0, Math.min(stops.length - 1, next));
    position.set(withSpring(stops[target], spring));
    commit(target);
  };
  useImperativeHandle(ref, () => ({ snapTo }));
  const [minimum, intermediate, maximum] = stops;
  const lastStops = useRef(slideIn ? null : stops);
  useEffect(() => {
    const next = [minimum, intermediate, maximum];
    const previous = lastStops.current;
    if (previous && next.every((stop, at) => stop === previous[at])) return;
    lastStops.current = next;
    position.set(
      previous
        ? withSpring(next[index], {
            ...motion.sheet,
            reduceMotion: ReduceMotion.System,
          })
        : withTiming(next[index], {
            duration: 500,
            easing: Easing.bezier(0.33, 1, 0.68, 1),
            reduceMotion: ReduceMotion.System,
          }),
    );
  }, [index, intermediate, maximum, minimum, position]);
  const nativeScroll = useMemo(() => Gesture.Native(), []);
  const pan = Gesture.Pan()
    .activeOffsetY([-12, 12])
    .failOffsetX([-24, 24])
    .maxPointers(1)
    .simultaneousWithExternalGesture(nativeScroll)
    .onTouchesDown((event, manager) => {
      const touch = event.changedTouches[0];
      if (!dragFromContent && touch && touch.y > headerEnd.get())
        manager.fail();
    })
    .onBegin((event) => {
      moved.set(false);
      fromContent.set(event.y > headerEnd.get());
    })
    .onStart((event) => {
      start.set(position.get());
      const pull =
        scrollAtMiddle &&
        canScroll &&
        fromContent.get() &&
        offset.get() <= 1 &&
        event.translationY > 0;
      pullFromScrollTop.set(pull);
      if (!scrollAtMiddle || !canScroll || !fromContent.get() || pull)
        cancelAnimation(position);
    })
    .onUpdate((event) => {
      if (
        fromContent.get() &&
        !pullFromScrollTop.get() &&
        ((scrollAtMiddle && canScroll) ||
          (start.get() <= minimum + 1 && (scrollOwnsDrag || offset.get() > 1)))
      )
        return;
      moved.set(true);
      position.set(
        Math.max(
          minimum,
          Math.min(
            onDismiss ? height : maximum,
            start.get() + event.translationY,
          ),
        ),
      );
    })
    .onEnd((event) => {
      if (!moved.get()) return;
      if (
        onDismiss &&
        (event.translationY > 72 ||
          (event.translationY > 26 && event.velocityY > 620))
      ) {
        position.set(
          withTiming(
            height,
            {
              duration: 220,
              easing: Easing.out(Easing.cubic),
              reduceMotion: ReduceMotion.System,
            },
            (finished) => {
              if (finished) scheduleOnRN(onDismiss);
            },
          ),
        );
        return;
      }
      const next = nearestSheetStop(position.get(), event.velocityY, stops);
      position.set(
        withSpring(stops[next], { ...spring, velocity: event.velocityY }),
      );
      scheduleOnRN(commit, next);
    })
    .onFinalize((_event, success) => {
      if (!success && moved.get())
        position.set(withSpring(stops[index], spring));
    });
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: position.get() }],
  }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[
          {
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            height: height - stops[0],
            // In the map sheet, keep the scroll viewport inside the visible detent.
            paddingBottom: scrollAtMiddle ? stops[index] - stops[0] : 0,
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
            overflow: "hidden",
          },
          style,
        ]}
      >
        <View
          onLayout={(event) => headerEnd.set(event.nativeEvent.layout.height)}
        >
          <Pressable
            accessibilityRole="adjustable"
            accessibilityLabel={label}
            accessibilityValue={{
              min: 0,
              max: 2,
              now: 2 - index,
              text: ["Expanded", "Half expanded", "Collapsed"][index],
            }}
            accessibilityActions={[
              { name: "increment" },
              { name: "decrement" },
            ]}
            onAccessibilityAction={({ nativeEvent }) =>
              snapTo(index + (nativeEvent.actionName === "increment" ? -1 : 1))
            }
            onPress={() => snapTo(index === 0 ? 2 : index - 1)}
            style={{
              height: 36,
              alignItems: "center",
              justifyContent: "center",
            }}
            hitSlop={{ left: 0, right: 0, top: 6, bottom: 6 }}
          >
            <View
              style={{
                width: 40,
                height: 5,
                borderRadius: 3,
                backgroundColor: handleColor ?? colors.line,
              }}
            />
          </Pressable>
          {header}
        </View>
        {renderScroll ? (
          renderScroll({
            gesture: nativeScroll,
            enabled: canScroll,
            onScroll,
          })
        ) : scroll ? (
          <GestureDetector key={scrollKey} gesture={nativeScroll}>
            <Animated.ScrollView
              ref={scrollRef}
              scrollEnabled={canScroll}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              scrollEventThrottle={16}
              onScroll={onScroll}
              onLayout={onScrollLayout}
              contentContainerStyle={{ paddingBottom: contentPaddingBottom }}
              style={{ flex: 1 }}
            >
              {children}
            </Animated.ScrollView>
          </GestureDetector>
        ) : (
          <View onLayout={onScrollLayout} style={{ flex: 1 }}>
            {children}
          </View>
        )}
        {footer}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              borderTopLeftRadius: radius.sheet,
              borderTopRightRadius: radius.sheet,
              borderColor: colors.line,
              borderTopWidth: StyleSheet.hairlineWidth,
            },
          ]}
        />
      </Animated.View>
    </GestureDetector>
  );
}
