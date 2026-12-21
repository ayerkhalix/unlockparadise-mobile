import { useCallback, useEffect, useState } from "react";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

// Both layers come from the original launcher icon.
const body = require("../../../assets/brand/palm-lock-body.png");
const shackle = require("../../../assets/brand/palm-lock-shackle.png");

export function easeThrough(time: number, start: number, end: number) {
  "worklet";
  const fraction = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return fraction * fraction * (3 - 2 * fraction);
}

export function PalmLockMark({
  progress,
  releaseAt = 0,
  size = 256,
  tintColor,
  onPainted,
}: {
  progress: SharedValue<number>;
  releaseAt?: number;
  size?: number;
  tintColor?: string;
  onPainted?: () => void;
}) {
  const [bodyPainted, setBodyPainted] = useState(false);
  const [shacklePainted, setShacklePainted] = useState(false);
  const showBody = useCallback(() => setBodyPainted(true), []);
  const showShackle = useCallback(() => setShacklePainted(true), []);
  useEffect(() => {
    if (bodyPainted && shacklePainted) onPainted?.();
  }, [bodyPainted, onPainted, shacklePainted]);

  const swing = useAnimatedStyle(() => {
    const time = (progress.get() - releaseAt) / (1 - releaseAt);
    const angle =
      47 * easeThrough(time, 0, 0.42) - 4 * easeThrough(time, 0.42, 0.63);
    return { transform: [{ rotate: `${angle}deg` }] };
  });

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          // Right shackle stem, measured from the original 256px artwork.
          { transformOrigin: [(149 / 256) * size, (99 / 256) * size, 0] },
          swing,
        ]}
      >
        <Image
          onDisplay={showShackle}
          onError={showShackle}
          source={shackle}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          tintColor={tintColor}
          cachePolicy="memory"
          accessible={false}
        />
      </Animated.View>
      <Image
        onDisplay={showBody}
        onError={showBody}
        source={body}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        tintColor={tintColor}
        cachePolicy="memory"
        accessible={false}
      />
    </View>
  );
}
