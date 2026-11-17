import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import {
  ReduceMotion,
  cancelAnimation,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { Pressable } from "react-native";
import { Icon } from "@/components/icon";
import { useAppTheme } from "@/theme";
import { confirmStructure } from "./trip-feedback";

export function StopHandle({
  title,
  disabled,
  onPress,
  onDrag,
  translation,
}: {
  title: string;
  disabled: boolean;
  onPress: () => void;
  onDrag?: (distance: number) => void;
  translation: SharedValue<number>;
}) {
  const { colors } = useAppTheme();
  const dragOrigin = useSharedValue(0);
  const pan = Gesture.Pan()
    .enabled(!disabled && Boolean(onDrag))
    .activateAfterLongPress(320)
    .onStart(() => {
      cancelAnimation(translation);
      dragOrigin.set(translation.get());
      scheduleOnRN(confirmStructure);
    })
    .onUpdate((event) => {
      translation.set(
        Math.min(220, Math.max(-220, dragOrigin.get() + event.translationY)),
      );
    })
    .onEnd((event, success) => {
      if (onDrag && success) scheduleOnRN(onDrag, event.translationY);
    })
    .onFinalize(() => {
      translation.set(
        withSpring(0, {
          stiffness: 320,
          damping: 32,
          overshootClamping: true,
          reduceMotion: ReduceMotion.System,
        }),
      );
    });
  return (
    <GestureDetector gesture={pan}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Stop actions for ${title}`}
        accessibilityHint={
          onDrag ? "Touch and hold, then drag to reorder" : undefined
        }
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => ({
          minWidth: 48,
          minHeight: 48,
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed ? 0.65 : 1,
        })}
      >
        <Icon name="more" size={18} color={colors.muted} />
      </Pressable>
    </GestureDetector>
  );
}
