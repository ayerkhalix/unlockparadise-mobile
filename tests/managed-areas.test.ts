import assert from "node:assert/strict";
import test from "node:test";
import { mapProjection, overviewCamera } from "../src/features/map/map-camera";
import {
  mapMetadataSchema,
  publishedCategoriesForArea,
} from "../src/lib/api/contracts";

const areas = [
  { slug: "coron", name: "Coron", coords: [120.206, 11.9988], zoom: 12.5 },
  { slug: "busuanga", name: "Busuanga", coords: [119.9361, 12.1332] },
  { slug: "balabac", name: "Balabac", coords: [117.0635, 7.9866] },
  { slug: "island-east", name: "Island East", coords: [119.2, 10.3] },
];
const metadata = mapMetadataSchema.parse({
  areas,
  categories: [
    { slug: "beaches", name: "Beaches", image: "beach.webp" },
    { slug: "lakes", name: "Lakes", image: "lake.webp" },
  ],
  availability: {
    coron: { beaches: 1 },
    busuanga: { lakes: 1 },
    "island-east": { lakes: 1 },
  },
  areaCategoryDisplay: {
    coron: { beaches: { visible: false }, lakes: { visible: true } },
    busuanga: { lakes: { visible: true, image: "custom.webp" } },
  },
});

test("only opted-in, published categories show and admin cameras survive the map API", () => {
  assert.equal(metadata.areas[0].zoom, 12.5);
  assert.deepEqual(publishedCategoriesForArea(metadata, "coron"), []);
  assert.deepEqual(publishedCategoriesForArea(metadata, "balabac"), []);
  assert.equal(
    publishedCategoriesForArea(metadata, "busuanga")[0]?.image,
    "custom.webp",
  );
  assert.equal(
    publishedCategoriesForArea(metadata, "island-east")[0]?.slug,
    "lakes",
  );
  assert.equal(publishedCategoriesForArea(metadata).length, 2);
  assert.equal(
    mapMetadataSchema.safeParse({
      ...metadata,
      areas: [{ ...areas[0], zoom: 18 }],
    }).success,
    false,
  );
});

test("north and south markers stay inside the phone viewport on cold and cached starts", () => {
  for (const view of [
    { width: 320, height: 568 },
    { width: 390, height: 764 },
    { width: 440, height: 832 },
    { width: 768, height: 1024 },
  ]) {
    for (const catalog of [[], metadata.areas]) {
      const project = mapProjection(overviewCamera(view, catalog), view);
      for (const area of metadata.areas) {
        const [x, y] = project(...area.coords);
        assert.ok(
          x > 25 && x < view.width - 25 && y > 80 && y < view.height - 35,
          JSON.stringify({ area, view, x, y }),
        );
      }
    }
  }
});
