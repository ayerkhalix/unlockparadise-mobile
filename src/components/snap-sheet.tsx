import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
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
  label,
  onChange,
  handleColor,
  scrollKey,
  renderScroll,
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
  label: string;
  onChange?: (index: number) => void;
  handleColor?: string;
  scrollKey?: string;
  renderScroll?: (body: SheetScroll) => ReactNode;
}) {
  const { colors } = useAppTheme();
  const stops = sheetStops(height, top, collapsed, middle);
  const [index, setIndex] = useState(initial);
  const position = useSharedValue(stops[initial]);
  const start = useSharedValue(stops[initial]);
  const offset = useSharedValue(0);
  const moved = useSharedValue(false);
  const headerEnd = useSharedValue(84);
  const fromContent = useSharedValue(false);
  const canScroll = index === 0 || (scrollAtMiddle && index === 1);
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
  useEffect(() => {
    position.set(
      withSpring([minimum, intermediate, maximum][index], {
        ...motion.sheet,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [height, index, intermediate, maximum, minimum, position]);
  const nativeScroll = useMemo(() => Gesture.Native(), []);
  const pan = Gesture.Pan()
    .activeOffsetY([-12, 12])
    .failOffsetX([-24, 24])
    .simultaneousWithExternalGesture(nativeScroll)
    .onBegin((event) => {
      moved.set(false);
      fromContent.set(event.y > headerEnd.get());
    })
    .onStart(() => {
      start.set(position.get());
      if (!scrollAtMiddle || !canScroll || !fromContent.get())
        cancelAnimation(position);
    })
    .onUpdate((event) => {
      if (
        fromContent.get() &&
        ((scrollAtMiddle && canScroll) ||
          (start.get() <= minimum + 1 && (scrollOwnsDrag || offset.get() > 1)))
      )
        return;
      moved.set(true);
      position.set(
        Math.max(minimum, Math.min(maximum, start.get() + event.translationY)),
      );
    })
    .onEnd((event) => {
      if (!moved.get()) return;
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
              scrollEnabled={canScroll}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              scrollEventThrottle={16}
              onScroll={onScroll}
              contentContainerStyle={{ paddingBottom: 32 }}
              style={{ flex: 1 }}
            >
              {children}
            </Animated.ScrollView>
          </GestureDetector>
        ) : (
          <View style={{ flex: 1 }}>{children}</View>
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
