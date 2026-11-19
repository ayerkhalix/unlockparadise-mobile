export function sheetStops(
  height: number,
  top: number,
  collapsed: number,
  middle: number,
) {
  const maximum = Math.max(0, height - Math.max(96, collapsed));
  const minimum = Math.max(0, Math.min(top, maximum));
  return [
    minimum,
    Math.max(minimum, Math.min(height - middle, maximum)),
    maximum,
  ];
}

export function nearestSheetStop(
  position: number,
  velocity: number,
  stops: number[],
) {
  "worklet";
  const projected = position + velocity * 0.16;
  let selected = 0;
  for (let index = 1; index < stops.length; index++) {
    if (
      Math.abs(stops[index] - projected) < Math.abs(stops[selected] - projected)
    )
      selected = index;
  }
  return selected;
}
