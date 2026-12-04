import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dragPosition,
  stopLandingOffset,
} from "../src/features/trips/stop-order";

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
