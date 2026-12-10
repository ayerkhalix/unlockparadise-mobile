import assert from "node:assert/strict";
import test from "node:test";
import { categoriesForArea, mapMetadataSchema } from "../src/lib/api/contracts";

test("area overrides swap the photo and hide categories while preserving the shared catalog", () => {
  const categories = [
    {
      name: "Beaches",
      slug: "beaches",
      image: "/default-beach.webp",
      imageAspectRatio: 1,
    },
    { name: "Islands", slug: "islands", image: "/default-island.webp" },
    { name: "Mountains", slug: "mountain-hikes", image: "" },
  ];
  const metadata = mapMetadataSchema.parse({
    areas: [],
    categories,
    availability: {},
    areaCategoryDisplay: {
      "el-nido": {
        beaches: {
          visible: true,
          image: "/el-nido-beach.webp",
          imageAspectRatio: 2,
        },
        islands: { visible: false },
      },
      "puerto-north": {
        "mountain-hikes": { visible: true, image: "/mountains.webp" },
      },
    },
  });
  assert.deepEqual(categoriesForArea(metadata, "el-nido"), [
    { ...categories[0], image: "/el-nido-beach.webp", imageAspectRatio: 2 },
    { ...categories[2], image: "/mountains.webp", imageAspectRatio: undefined },
  ]);
  assert.deepEqual(categoriesForArea(metadata, "puerto-princesa"), [
    ...categories.slice(0, 2),
    { ...categories[2], image: "/mountains.webp", imageAspectRatio: undefined },
  ]);
  const legacy = mapMetadataSchema.parse({
    areas: [],
    categories,
    availability: {},
  });
  assert.deepEqual(categoriesForArea(legacy, "el-nido"), categories);
});
