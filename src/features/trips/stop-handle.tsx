import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import {
  ReduceMotion,
  withTiming,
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
  const pan = Gesture.Pan()
    .enabled(!disabled && Boolean(onDrag))
    .activateAfterLongPress(320)
    .onStart(() => {
      scheduleOnRN(confirmStructure);
    })
    .onUpdate((event) => {
      translation.set(Math.min(220, Math.max(-220, event.translationY)));
    })
    .onEnd((event, success) => {
      if (onDrag && success) scheduleOnRN(onDrag, event.translationY);
    })
    .onFinalize(() => {
      translation.set(
        withTiming(0, {
          duration: 160,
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
        style={{
          minWidth: 48,
          minHeight: 48,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="more" size={18} color={colors.muted} />
      </Pressable>
    </GestureDetector>
  );
}
