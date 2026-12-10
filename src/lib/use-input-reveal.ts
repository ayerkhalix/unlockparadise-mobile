import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type RefObject,
} from "react";
import {
  Keyboard,
  Platform,
  TextInput,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useIsFocused } from "expo-router";
import { spacing } from "@/theme";

/** Keep the active field inside the actual scrolling viewport as the IME resizes it. */
export function useInputReveal(
  scroll: RefObject<ComponentRef<typeof ScrollView> | null>,
  padding = spacing.md,
) {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const offset = useRef(0);
  const frame = useRef<number | undefined>(undefined);
  const reveal = useCallback(() => {
    if (!focused) return;
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined;
      const view = scroll.current;
      const content = view?.getInnerViewRef();
      const input = TextInput.State.currentlyFocusedInput();
      if (!view || !content || !input) return;
      view.getNativeScrollRef()?.measureInWindow((_x, y, _width, height) => {
        const keyboardTop = Keyboard.metrics()?.screenY ?? y + height;
        const available = Math.min(height, keyboardTop - y);
        if (Platform.OS === "android") {
          // Edge-to-edge screens can keep their full height behind the IME.
          // Give the last field room to scroll above it, even if the footer shrinks.
          setKeyboardOverlap(Math.max(0, Math.ceil(height - available)));
        }
        if (available <= 0) return;
        input.measureLayout(content, (_x, top, _width, inputHeight) => {
          if (TextInput.State.currentlyFocusedInput() !== input) return;
          const firstVisible = Math.max(0, top - padding);
          const lastVisible = Math.min(
            top + inputHeight + padding,
            firstVisible + available,
          );
          const next = Math.min(
            Math.max(offset.current, lastVisible - available),
            firstVisible,
          );
          if (Math.abs(next - offset.current) > 1)
            view.scrollTo({ y: next, animated: !reduced });
        });
      });
    });
  }, [focused, padding, reduced, scroll]);

  useEffect(() => {
    if (focused && Keyboard.isVisible()) reveal();
    const show = Keyboard.addListener("keyboardDidShow", reveal);
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboardOverlap(0),
    );
    return () => {
      show.remove();
      hide.remove();
      if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    };
  }, [focused, reveal]);

  return useMemo(
    () => ({
      keyboardOverlap: focused ? keyboardOverlap : 0,
      scrollProps: {
        onContentSizeChange: () => {
          if (Keyboard.isVisible()) reveal();
        },
        onLayout: () => {
          if (TextInput.State.currentlyFocusedInput()) reveal();
        },
        onScroll: ({
          nativeEvent,
        }: NativeSyntheticEvent<NativeScrollEvent>) => {
          offset.current = nativeEvent.contentOffset.y;
        },
        scrollEventThrottle: 32,
      },
    }),
    [focused, keyboardOverlap, reveal],
  );
}
