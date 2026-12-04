export type StopFrame = { y: number; height: number };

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
