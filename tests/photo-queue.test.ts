import test from "node:test";
import assert from "node:assert/strict";
import { createCardPreviews } from "../src/lib/media/card-preview";
import {
  coverWindow,
  createPhotoQueue,
  galleryWindow,
} from "../src/lib/media/photo-queue";

test("the detail preview bridges unmounted slides for the exact account and photo", () => {
  let now = 0;
  const previews = createCardPreviews(() => now);
  const releaseFeed = previews.show("owner:one", "same-cover");
  const releaseMap = previews.show("owner:one", "same-cover");
  assert.equal(previews.key("owner:one"), "same-cover");
  assert.equal(previews.key("other:one"), undefined);
  assert.equal(previews.key("owner:two"), undefined);
  assert.equal(previews.key("one"), undefined);
  releaseFeed();
  now += 35_000;
  assert.equal(previews.key("owner:one"), "same-cover");
  releaseMap();
  now += 1_000;
  assert.equal(previews.key("owner:one"), "same-cover");
  assert.equal(previews.key("other:one"), undefined);
  now += 29_000;
  assert.equal(previews.key("owner:one"), undefined);
});

test("recent preview keys are bounded and a new rendition replaces its predecessor", () => {
  const previews = createCardPreviews();
  for (let i = 0; i < 17; i++) previews.show(String(i), String(i))();
  assert.equal(previews.key("0"), undefined);
  assert.equal(previews.key("1"), "1");
  previews.show("1", "new")();
  assert.equal(previews.key("1"), "new");
});

test("scroll warm-up bounds concurrency, skips abandoned cards, and shares active work", async () => {
  let active = true;
  const started: string[] = [];
  const release: (() => void)[] = [];
  const warm = createPhotoQueue(async (url) => {
    started.push(url);
    await new Promise<void>((resolve) => release.push(resolve));
  });
  const on = () => true;
  const first = warm("one", on);
  const second = warm("two", on);
  const abandoned = warm("three", () => active);
  const shared = warm("four", () => active);
  assert.equal(shared, warm("four", on));
  assert.equal(first, warm("one", on));
  assert.deepEqual(started, ["one", "two"]);
  active = false;
  release[0]();
  await first;
  assert.deepEqual(started, ["one", "two", "four"]);
  release[1]();
  release[2]();
  await Promise.all([second, abandoned, shared]);
});

test("a failed load releases its slot and can be retried", async () => {
  let count = 0;
  const warm = createPhotoQueue(async () => {
    if (++count === 1) throw new Error("offline");
  }, 1);
  await warm("cover", () => true);
  await warm("cover", () => true);
  assert.equal(count, 2);
});

test("large galleries always prepare the selected image and its neighbors in a single bounded batch", () => {
  const photos = Array.from({ length: 97 }, (_, i) => i);
  for (const i of photos) {
    const window = galleryWindow(photos, i);
    assert.ok(window.length <= 12);
    for (const visible of photos.slice(Math.max(0, i - 1), i + 2))
      assert.ok(window.includes(visible));
  }
  assert.deepEqual(galleryWindow(photos, 8), galleryWindow(photos, 15));
});

test("adjacent cards share a signing group and never request the whole feed", () => {
  const places = Array.from({ length: 40 }, (_, index) => index);
  const groups = places.map((i) => coverWindow(places, i));
  assert.deepEqual(groups[0], groups[5]);
  assert.deepEqual(groups[6], [6, 7, 8, 9, 10, 11]);
  assert.equal(new Set(groups.map((group) => group.join(","))).size, 7);
  assert.deepEqual(groups[39], [36, 37, 38, 39]);
  assert.ok(groups.every((group, index) => group.includes(index)));
});
