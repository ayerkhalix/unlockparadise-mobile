import { Image } from "expo-image";
import type { MapCanvasProps } from "./map-canvas.types";
import { useEffect } from "react";
export function MapCanvas({ onUnavailable }: MapCanvasProps) {
  useEffect(() => {
    onUnavailable({
      kind: "preview",
      message: "Map preview · Live map in the mobile development build",
    });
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
