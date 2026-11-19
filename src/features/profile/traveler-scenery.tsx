import { View } from "react-native";
import { Image } from "expo-image";
import { useAppTheme } from "@/theme";
import { travelerThemes, type TravelerTheme } from "@/lib/traveler-theme";

export function TravelerScenery({
  theme,
  variant = "panel",
  surface,
}: {
  theme: TravelerTheme;
  variant?: "panel" | "collection-tab";
  surface?: string;
}) {
  const { scheme, colors } = useAppTheme();
  const tab = variant === "collection-tab";
  const ground = surface ?? colors.raised;
  const cell = travelerThemes[theme].scene;
  const size = tab ? 104 : 180;
  const row = cell >= 3 ? 1 : 0;
  const scale = size / 512;
  return (
    <View
      pointerEvents="none"
      accessible={false}
      style={{
        position: "absolute",
        right: 0,
        bottom: 0,
        width: size,
        height: (row ? 464 : 560) * scale,
        overflow: "hidden",
        opacity: tab
          ? scheme === "dark"
            ? 0.31
            : 0.48
          : scheme === "dark"
            ? 0.18
            : 0.38,
      }}
    >
      <Image
        source={require("../../../assets/traveler/palawan-scenes.png")}
        contentFit="fill"
        style={{
          position: "absolute",
          width: size * 3,
          height: 1024 * scale,
          left: -(cell % 3) * size,
          top: row ? -560 * scale : 0,
        }}
      />
      <View
        style={{
          position: "absolute",
          inset: 0,
          experimental_backgroundImage: `linear-gradient(90deg, ${ground} 0%, ${ground}00 80%)`,
        }}
      />
    </View>
  );
}
