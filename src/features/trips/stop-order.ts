import type { TripStop } from "@/lib/api/trips";

export type StopFrame = { y: number; height: number };

export function shorterRouteOrder(stops: TripStop[]) {
  const nodes = stops.flatMap((stop) =>
    stop.place?.coordinates
      ? [{ stop, coordinates: stop.place.coordinates }]
      : [],
  );
  if (nodes.length < 3 || nodes.length !== stops.length) return undefined;
  const order = [...nodes];
  const distance = (a: (typeof nodes)[number], b: (typeof nodes)[number]) => {
    const [lngA, latA] = a.coordinates;
    const [lngB, latB] = b.coordinates;
    return Math.hypot(
      (lngB - lngA) * Math.cos(((latA + latB) * Math.PI) / 360),
      latB - latA,
    );
  };
  // Keep the first stop as the departure point and scheduled visits in place.
  // Try shorter reversals within each run of flexible stops.
  let changed = false;
  for (let pass = 0; pass < order.length; pass++) {
    let improved = false;
    for (let start = 1; start < order.length - 1; start++) {
      const first = order[start];
      if (first.stop.start_time || first.stop.end_time) continue;
      for (let end = start + 1; end < order.length; end++) {
        const last = order[end];
        if (last.stop.start_time || last.stop.end_time) break;
        const before = order[start - 1];
        const after = order[end + 1];
        const current =
          distance(before, first) + (after ? distance(last, after) : 0);
        const reversed =
          distance(before, last) + (after ? distance(first, after) : 0);
        if (reversed + 0.00001 < current) {
          order.splice(
            start,
            end - start + 1,
            ...order.slice(start, end + 1).reverse(),
          );
          improved = true;
          changed = true;
          break;
        }
      }
    }
    if (!improved) break;
  }
  return changed ? order.map(({ stop }) => stop.id) : undefined;
}

export function stopLandingOffset(
  frames: StopFrame[],
  from: number,
  to: number,
) {
  "worklet";
  const source = frames[from];
  const target = frames[to];
  return target.y - source.y + (to > from ? target.height - source.height : 0);
}

export function dragPosition(
  frames: StopFrame[],
  from: number,
  distance: number,
) {
  "worklet";
  const first = frames[0];
  const last = frames[frames.length - 1];
  const source = frames[from];
  const offset = Math.min(
    last.y + last.height - source.y - source.height,
    Math.max(first.y - source.y, distance),
  );
  let target = from;
  const direction = Math.sign(offset);
  if (direction) {
    // Cross halfway between insertion points so tall stops can pass short ones.
    while (frames[target + direction]) {
      const next = target + direction;
      const halfway =
        (stopLandingOffset(frames, from, target) +
          stopLandingOffset(frames, from, next)) /
        2;
      if (direction * offset < direction * halfway) break;
      target = next;
    }
  }
  return { offset, target };
}
