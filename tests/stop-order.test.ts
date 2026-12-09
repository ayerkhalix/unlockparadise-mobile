import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dragPosition,
  shorterRouteOrder,
  stopLandingOffset,
} from "../src/features/trips/stop-order";
import type { TripStop } from "../src/lib/api/trips";

const frames = [
  { y: 0, height: 180 },
  { y: 180, height: 80 },
  { y: 260, height: 120 },
];

test("a long stop crosses each insertion point using the neighbor's measured height", () => {
  assert.deepEqual(dragPosition(frames, 0, 39), { offset: 39, target: 0 });
  assert.deepEqual(dragPosition(frames, 0, 40), { offset: 40, target: 1 });
  assert.deepEqual(dragPosition(frames, 0, 140), { offset: 140, target: 2 });
  assert.equal(stopLandingOffset(frames, 0, 2), 200);
});

test("a dragged stop stays inside its day and can return to its original position", () => {
  assert.deepEqual(dragPosition(frames, 2, -900), { offset: -260, target: 0 });
  assert.deepEqual(dragPosition(frames, 2, -40), { offset: -40, target: 1 });
  assert.deepEqual(dragPosition(frames, 2, -1), { offset: -1, target: 2 });
  assert.deepEqual(dragPosition(frames, 2, 100), { offset: 0, target: 2 });
  assert.equal(stopLandingOffset(frames, 2, 1), -80);
});

test("route optimization shortens flexible legs while preserving departure and timed visits", () => {
  const stops: TripStop[] = [0, 3, 1, 4, 6, 5].map((offset, position) => ({
    id: String(position),
    day_id: "day",
    position,
    notes: "",
    start_time: position === 3 ? "12:00" : null,
    end_time: position === 3 ? "13:00" : null,
    place: {
      title: String(position),
      area: "Puerto North",
      category: "Beaches",
      image: null,
      coordinates: [118 + offset / 10, 10],
    },
  }));

  assert.deepEqual(shorterRouteOrder(stops), ["0", "2", "1", "3", "5", "4"]);
  assert.equal(
    shorterRouteOrder(stops.map((stop) => ({ ...stop, place: null }))),
    undefined,
  );
});
