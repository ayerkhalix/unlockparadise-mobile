export function panLimit(photo: number, viewport: number, scale: number) {
  "worklet";
  return Math.max(0, (photo * scale - viewport) / 2);
}

export function clampPhotoOffset(value: number, limit: number) {
  "worklet";
  return Math.min(limit, Math.max(-limit, value));
}

export function galleryAxis(translationX: number, translationY: number) {
  "worklet";
  const x = Math.abs(translationX);
  const y = Math.abs(translationY);
  if (Math.max(x, y) < 4) return;
  return x > y ? "horizontal" : "vertical";
}

export function galleryRelease(
  axis: "horizontal" | "vertical",
  distance: number,
  velocity: number,
  width: number,
) {
  "worklet";
  const projected = distance + velocity * 0.14;
  if (axis === "vertical")
    return distance > 36 && projected > 135 ? "dismiss" : "reset";
  if (
    Math.abs(distance) < 24 ||
    Math.abs(projected) < Math.min(width * 0.29, 110)
  )
    return "reset";
  return projected < 0 ? "next" : "previous";
}
