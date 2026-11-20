import assert from "node:assert/strict";
import test from "node:test";
import {
  clampPhotoOffset,
  galleryAxis,
  galleryRelease,
  panLimit,
} from "../src/features/places/gallery-geometry";

test("drag direction waits for movement after the recognizer activates", () => {
  assert.equal(galleryAxis(0, 0), undefined);
  assert.equal(galleryAxis(2, -1), undefined);
  assert.equal(galleryAxis(5, 20), "vertical");
  assert.equal(galleryAxis(-30, 4), "horizontal");
});

test("fitted photo drags commit a page or dismiss only along their chosen axis", () => {
  assert.equal(galleryRelease("horizontal", -84, -330, 400), "next");
  assert.equal(galleryRelease("horizontal", 116, 0, 400), "previous");
  assert.equal(galleryRelease("horizontal", 12, 5000, 400), "reset");
  assert.equal(galleryRelease("vertical", 103, 440, 400), "dismiss");
  assert.equal(galleryRelease("vertical", -380, -600, 400), "reset");
  assert.equal(galleryRelease("vertical", 18, 1800, 400), "reset");
});

test("photo panning stays within the actual fitted image at its current scale", () => {
  assert.equal(panLimit(400, 400, 1), 0);
  assert.equal(panLimit(180, 800, 2.5), 0);
  assert.equal(panLimit(400, 400, 2.5), 300);
  assert.equal(clampPhotoOffset(-400, 300), -300);
  assert.equal(clampPhotoOffset(400, 300), 300);
});
