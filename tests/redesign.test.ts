import assert from "node:assert/strict";
import test from "node:test";
import { nearestSheetStop, sheetStops } from "../src/components/sheet-geometry";
import { interestKeys } from "../src/lib/api/traveler";
import {
  resolveTravelerBadge,
  resolveTravelerTheme,
} from "../src/lib/traveler-theme";

test("sheet detents stay ordered within the measured viewport", () => {
  for (const height of [320, 640, 880, 1100]) {
    const stops = sheetStops(height, 96, 170, height * 0.55);
    assert.ok(stops[0] >= 0);
    assert.ok(stops[0] <= stops[1] && stops[1] <= stops[2]);
    assert.ok(stops[2] <= height);
  }
  assert.deepEqual(sheetStops(120, 200, 300, 600), [0, 0, 0]);
});

test("sheet snapping honors drag velocity and boundaries", () => {
  const stops = [80, 400, 700];
  assert.equal(nearestSheetStop(410, 0, stops), 1);
  assert.equal(nearestSheetStop(410, -1800, stops), 0);
  assert.equal(nearestSheetStop(410, 1800, stops), 2);
  assert.equal(nearestSheetStop(-200, -4000, stops), 0);
});

test("traveler scenery is stable for the same interests and neutral when absent", () => {
  assert.equal(resolveTravelerTheme(undefined), "neutral");
  assert.equal(resolveTravelerTheme([]), "neutral");
  assert.equal(resolveTravelerTheme(["unknown"]), "neutral");
  assert.equal(resolveTravelerTheme(["mountain", "beach"]), "beach");
  assert.equal(resolveTravelerTheme(["beach", "mountain"]), "beach");
  assert.equal(resolveTravelerTheme(["coffee"]), "coffee");
  assert.equal(resolveTravelerTheme(["food", "coffee"]), "food");
  assert.equal(resolveTravelerTheme(["culture"]), "culture");
  assert.equal(resolveTravelerTheme([...interestKeys].reverse()), "wildcard");
});

test("traveler badges keep true interest mixes and reserve Wildcard for all six", () => {
  assert.deepEqual(resolveTravelerBadge([...interestKeys].reverse()), {
    kind: "wildcard",
    title: "The Wildcard",
    motifs: interestKeys,
  });
  assert.deepEqual(resolveTravelerBadge(["waterfall", "beach", "river"]), {
    kind: "beach",
    title: "Coast & Stream Chaser",
    motifs: ["beach", "river"],
  });
  assert.deepEqual(resolveTravelerBadge(["nature"]), {
    kind: "river",
    title: "Wild Terrain Adventurer",
    motifs: ["river", "mountain"],
  });
  assert.equal(resolveTravelerBadge(["food"]).kind, "food");
  assert.equal(resolveTravelerBadge(["coffee"]).kind, "coffee");
  assert.equal(resolveTravelerBadge(["unknown"]).kind, "neutral");
});
