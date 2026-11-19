import { test } from "node:test";
import assert from "node:assert/strict";
import {
  publicPlaceSchema,
  memberPlacesSchema,
  publicPhotos,
  placesPath,
  placeDetailSchema,
} from "../src/lib/api/places";
import { publicImageUrl } from "../src/lib/media/public-image";
import { guideText } from "../src/lib/media/guide-text";
import {
  classifyLink,
  emptyWelcome,
  resolveStartup,
} from "../src/lib/startup/intent";
const id = "a68a1305-ce17-4520-9154-b1ea91d29292";
const mediaId = "d4cffae8-1b90-4712-9faa-1b6c22eb1573";
const photo = {
  kind: "cover",
  position: 0,
  focal_x: 75,
  focal_y: 20,
  media: { id: mediaId, status: "ready" },
};

test("guide text preserves readable paragraphs without executing rich HTML", () => {
  const result = guideText(
    "<p>Swim &amp; explore.</p><script>alert(1)</script><style>body{color:red}</style><ul><li>Bring water</li><li>Take a boat &#x1f6a4;</li></ul>",
  );
  assert.match(result, /Swim & explore\./);
  assert.match(result, /• Bring water\n• Take a boat 🚤/);
  assert.doesNotMatch(result, /alert|color:red|<\/?[a-z]/i);
  assert.doesNotThrow(() => guideText("&#99999999;"));
});

test("member catalog titles survive decoding and are stripped from public summaries", () => {
  const [place] = memberPlacesSchema.parse({
    data: [
      {
        id,
        slug: "member-place",
        title: "Member place",
        vip_content: true,
        place_media: [photo],
        place_details: { latitude: 9, longitude: 118 },
      },
    ],
  }).data;
  assert.equal(place.title, "Member place");
  assert.equal("place_details" in place, false);
  assert.deepEqual(place.place_media, []);
  assert.match(publicPhotos(place)[0].source, /^\/api\/previews\//);
  assert.equal(publicPlaceSchema.parse(place).title, "Explorer+ destination");
});

test("public reader strips accidentally broadened premium fields before cache/UI", () => {
  const place = publicPlaceSchema.parse({
    id,
    slug: "hidden-name",
    title: "Hidden name",
    vip_content: true,
    travel_minutes: 14,
    accessibility: ["Boat"],
    assets: ["Hidden amenity"],
    place_media: [photo],
    preview_id: id,
    place_details: { latitude: 9, longitude: 118 },
  });
  assert.equal(place.slug, id);
  assert.equal(place.title, "Explorer+ destination");
  assert.equal(place.travel_minutes, null);
  assert.deepEqual(place.place_media, []);
  assert.deepEqual(place.accessibility, []);
  assert.deepEqual(place.assets, []);
  assert.equal("place_details" in place, false);
  assert.match(publicPhotos(place)[0].source, /^\/api\/previews\//);
  assert.deepEqual(publicPhotos({ ...place, preview_id: mediaId }), []);
});
test("public photos keep cover order, focal crop and deduplicate gallery media", () => {
  const place = publicPlaceSchema.parse({
    id,
    slug: "public-place",
    title: "Public place",
    vip_content: false,
    place_media: [
      { ...photo, kind: "gallery" },
      { ...photo, media: { id, status: "processing" } },
      photo,
    ],
  });
  assert.deepEqual(publicPhotos(place), [
    { source: `/api/media/${mediaId}/`, x: 75, y: 20 },
  ]);
});
test("public detail refuses premium records even on an unexpected 200", () => {
  assert.throws(() =>
    placeDetailSchema.parse({
      data: {
        id,
        slug: "hidden",
        title: "Hidden",
        vip_content: true,
        place_details: null,
      },
    }),
  );
});
test("image delivery is density-aware and accepts only the audited public paths", () => {
  const origin = "https://api.example.com";
  const url = publicImageUrl(
    `/api/media/${mediaId}/?token=bad&width=256&focus_x=75`,
    origin,
    360,
    3,
  )!;
  assert.equal(new URL(url).searchParams.get("width"), "1080");
  assert.equal(new URL(url).searchParams.has("token"), false);
  assert.equal(new URL(url).searchParams.has("focus_x"), false);
  assert.equal(
    publicImageUrl("https://foreign.example/image.jpg", origin, 360, 3),
    null,
  );
  assert.equal(
    publicImageUrl("//foreign.example/image.jpg", origin, 360, 3),
    null,
  );
  assert.equal(
    publicImageUrl("/storage/v1/render/image/private/a.jpg", origin, 360, 3),
    null,
  );
  assert.equal(
    publicImageUrl("/api/media/../../private.jpg", origin, 360, 3),
    null,
  );
  assert.match(
    publicImageUrl("/original/photos/beach.jpg", origin, 160, 2)!,
    /_next\/image\?url=/,
  );
  assert.equal(
    new URL(
      publicImageUrl(`/api/media/${mediaId}/`, origin, 1200, 3)!,
    ).searchParams.get("width"),
    "1920",
  );
});
test("search is encoded, trimmed, bounded and keeps pagination scoped to its filters", () => {
  const result = new URL(
    placesPath("el-nido", "beaches", "  coast & boat  ", 24),
    "https://api.example.com",
  );
  assert.equal(result.searchParams.get("search"), "coast & boat");
  assert.equal(result.searchParams.get("offset"), "24");
  assert.equal(result.searchParams.get("category"), "beaches");
  assert.equal(result.searchParams.get("area"), "el-nido");
  assert.equal(
    new URL(placesPath("el-nido", "", "   "), result.origin).searchParams.has(
      "search",
    ),
    false,
  );
  assert.equal(
    new URL(
      placesPath("el-nido", "", "a".repeat(220)),
      result.origin,
    ).searchParams.get("search")?.length,
    200,
  );
});
test("destination links discard query credentials and leave welcome unseen", () => {
  const intent = classifyLink(
    `https://unlockparadise.ph/place/${id}/?token=private`,
  );
  assert.equal(intent.route, `/place/${id}`);
  assert.equal(resolveStartup(emptyWelcome, intent, false), `/place/${id}`);
  assert.equal(emptyWelcome.state, "unseen");
  assert.equal(classifyLink("unlockparadise://place/a%2Fb").route, "/");
});
