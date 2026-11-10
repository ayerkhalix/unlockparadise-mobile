import { Image } from "expo-image";
import type { MapCanvasProps } from "./map-canvas.types";
import { useEffect } from "react";
export function MapCanvas({ onUnavailable }: MapCanvasProps) {
  useEffect(() => {
    onUnavailable(
      "Interactive maps are available in the mobile development build. Browse the list below.",
    );
  }, [onUnavailable]);
  return (
    <Image
      source={require("../../../assets/brand/palawan.svg")}
      style={{ flex: 1 }}
      contentFit="contain"
      accessibilityLabel="Static Palawan overview"
    />
  );
}
