import type { StyleProp, ViewStyle } from "react-native";
import type { IconName } from "@/components/icon";
import { ProtectedPhoto, type PhotoPriority } from "@/components/public-photo";

export function isTripPhotoSource(
  source: string | null | undefined,
): source is string {
  return /^\/api\/media\/[a-f0-9-]{36}\/(?:\?[^#]*)?$/i.test(source ?? "");
}

export function TripPhoto({
  source,
  size,
  label,
  onDisplay,
  aspectRatio = 1,
  style,
  fallbackColor,
  fallbackIcon,
  priority,
}: {
  source: string;
  size: number;
  label: string;
  onDisplay?: () => void;
  aspectRatio?: number;
  style?: StyleProp<ViewStyle>;
  fallbackColor?: string;
  fallbackIcon?: IconName;
  priority?: PhotoPriority;
}) {
  // The shared planner returns relative media paths with optional crop metadata.
  if (!isTripPhotoSource(source)) return null;
  const [path, params] = source.split("?");
  const crop = new URLSearchParams(params);
  const point = (key: string) => {
    const value = Number(crop.get(key) ?? 50);
    return Number.isFinite(value) && value >= 0 && value <= 100 ? value : 50;
  };
  return (
    <ProtectedPhoto
      source={path}
      label={label}
      width={size}
      aspectRatio={aspectRatio}
      x={point("focus_x")}
      y={point("focus_y")}
      onDisplay={onDisplay}
      style={style}
      fallbackColor={fallbackColor}
      fallbackIcon={fallbackIcon}
      priority={priority}
    />
  );
}
