import { createContext, useEffect, useState } from "react";
import { Text, View, type ColorValue } from "react-native";
import { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { CompassDial } from "@/components/paradise-compass";
import storage from "@/lib/startup/settings-storage";
import { radius, spacing, useAppTheme } from "@/theme";

export const MapTabCompass = createContext<{
  bearing: SharedValue<number>;
  registerNorthReset: (reset: () => void) => () => void;
} | null>(null);

export function MapTabNeedle({
  bearing,
  color,
}: {
  bearing: SharedValue<number>;
  color: ColorValue;
}) {
  const needleStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: -bearing.get() + "deg" }],
  }));
  return <CompassDial dimension={36} ink={color} needleStyle={needleStyle} />;
}

const hintKey = "upd.map.north-tip.v1";

export function NorthResetHint() {
  const { typography, colors } = useAppTheme();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let mounted = true;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    void storage
      .getItem(hintKey)
      .then((seen) => {
        if (!mounted || seen) return;
        setVisible(true);
        void storage.setItem(hintKey, "seen").catch(() => {});
        timeout = setTimeout(() => setVisible(false), 4000);
      })
      .catch(() => {});
    return () => {
      mounted = false;
      clearTimeout(timeout);
    };
  }, []);
  if (!visible) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        alignSelf: "center",
        bottom: spacing.lg,
        maxWidth: "64%",
        borderRadius: radius.pill,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        backgroundColor: colors.surface,
      }}
    >
      <Text
        style={{
          ...typography.captionStrong,
          color: colors.text,
          textAlign: "center",
        }}
      >
        Tap Map to face north
      </Text>
    </View>
  );
}
