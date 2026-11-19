import { ProtectedPhoto } from "@/components/public-photo";

export function TripPhoto({
  source,
  size,
  label,
  onDisplay,
  aspectRatio = 1,
}: {
  source: string;
  size: number;
  label: string;
  onDisplay?: () => void;
  aspectRatio?: number;
}) {
  // The shared planner returns relative media paths with optional crop metadata.
  if (!/^\/api\/media\/[a-f0-9-]{36}\/(?:\?[^#]*)?$/i.test(source)) return null;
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
    />
  );
}
