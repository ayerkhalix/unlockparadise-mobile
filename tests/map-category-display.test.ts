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
    },
  });
  assert.deepEqual(categoriesForArea(metadata, "el-nido"), [
    { ...categories[0], image: "/el-nido-beach.webp", imageAspectRatio: 2 },
  ]);
  assert.deepEqual(categoriesForArea(metadata, "puerto-princesa"), categories);
  const legacy = mapMetadataSchema.parse({
    areas: [],
    categories,
    availability: {},
  });
  assert.deepEqual(categoriesForArea(legacy, "el-nido"), categories);
});
