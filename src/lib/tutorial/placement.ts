export type TipRect = { x: number; y: number; width: number; height: number };

export function visibleTarget(rect: TipRect, frame: TipRect) {
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.x >= frame.x &&
    rect.y >= frame.y &&
    rect.x + rect.width <= frame.x + frame.width &&
    rect.y + rect.height <= frame.y + frame.height
  );
}

export function tipPlacement(
  target: TipRect,
  space: TipRect,
  width: number,
  height: number,
  gap: number,
) {
  if (height <= 0 || width <= 0 || width > space.width) return undefined;
  const left = Math.max(
    space.x,
    Math.min(
      target.x + (target.width - width) / 2,
      space.x + space.width - width,
    ),
  );
  const end = space.y + space.height;
  const above = Math.min(end, target.y - gap) - height;
  if (above >= space.y) return { left, top: above };
  const below = Math.max(space.y, target.y + target.height + gap);
  if (below + height <= end) return { left, top: below };
  return undefined;
}
