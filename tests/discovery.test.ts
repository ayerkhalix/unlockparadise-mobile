import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyDiscoveryFilters,
  defaultDiscoveryFilters,
  discoveryFilterCount,
  discoveryFiltersForCategory,
} from "../src/lib/api/discovery-filters";
import { featuresForCategories } from "../src/lib/api/destination-features";
import {
  publicPlaceSchema,
  memberPlacesSchema,
  publicPhotos,
  placesPath,
  readPlacesByTravelTime,
  filterDiscoveryPlaces,
  placeDetailSchema,
} from "../src/lib/api/places";
import {
  displayPhotoDensity,
  preparedWidth,
  publicImageUrl,
} from "../src/lib/media/public-image";
import { guideText } from "../src/lib/media/guide-text";
import {
  journeyLegs,
  journeyTotal,
  legDuration,
} from "../src/features/places/journey";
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

test("category features keep existing accommodation tags and clear unavailable choices", () => {
  assert.ok(
    featuresForCategories(["beaches"]).some(({ label }) => label === "Surf"),
  );
  assert.ok(
    featuresForCategories(["rivers"]).some(
      ({ label }) => label === "Kubo rentals",
    ),
  );
  assert.ok(
    !featuresForCategories(["islands"]).some(({ label }) => label === "Surf"),
  );
  assert.deepEqual(
    discoveryFiltersForCategory(
      {
        ...defaultDiscoveryFilters,
        assets: ["sunset-view", "Accommodation available"],
      },
      "mountain-hikes",
    ).assets,
    ["sunset-view"],
  );
});

test("distance requests retain filters and round the origin", () => {
  const path = new URL(
    placesPath("el-nido", "beaches", "cove", 24, [119.39658, 11.16942]),
    "https://api.example.com",
  );
  assert.deepEqual(Object.fromEntries(path.searchParams), {
    limit: "24",
    offset: "24",
    area: "el-nido",
    category: "beaches",
    search: "cove",
    sort: "distance",
    lng: "119.397",
    lat: "11.169",
  });
});

test("browse orders the full catalog by published travel time", async () => {
  const confirmed = (
    id: string,
    travel_minutes: number | null,
    vip_content = false,
  ) =>
    publicPlaceSchema.parse({
      id,
      slug: id,
      title: id,
      vip_content,
      travel_minutes,
    });
  const locked = confirmed(id, 1, true);
  const far = confirmed(mediaId, 65);
  const near = confirmed("e62b6089-d472-47d4-85a7-6636ec2f1f35", 12);
  const archived = confirmed("8017d587-9406-446d-b74d-7976a489ed59", null);
  const calls: number[] = [];
  const results = await readPlacesByTravelTime(async (offset, limit) => {
    calls.push(offset);
    return {
      data:
        offset === 0
          ? [far, locked]
          : offset === limit
            ? [far, near, archived]
            : [],
    };
  }, 4);
  assert.deepEqual(calls, [0, 100]);
  assert.deepEqual(
    results.map(({ id }) => id),
    [near.id, far.id, locked.id, archived.id],
  );
  assert.equal(results[2].travel_minutes, null);
});

test("Browse matches from the first letter and highlights name prefixes before word matches", () => {
  const places = [
    "Pops District",
    "New Café",
    "Café Athena",
    "Canigaran Beach",
  ].map((title) =>
    publicPlaceSchema.parse({ id, slug: id, title, vip_content: false }),
  );
  assert.deepEqual(
    filterDiscoveryPlaces(places, "c").map(({ title }) => title),
    ["Café Athena", "Canigaran Beach", "New Café"],
  );
  assert.deepEqual(
    filterDiscoveryPlaces(places, "cafe a").map(({ title }) => title),
    ["Café Athena"],
  );
});

test("Browse combines transport, features, and travel time without hiding 80+ minute trips", () => {
  const makePlace = (
    title: string,
    accessibility: string[],
    assets: string[],
    travel_minutes: number | null,
  ) =>
    publicPlaceSchema.parse({
      id,
      slug: id,
      title,
      vip_content: false,
      travel_minutes,
      accessibility,
      assets,
    });
  const places = [
    makePlace("Near lagoon", ["Boat"], ["Sunrise view"], 20),
    makePlace("Far beach", ["Motorcycle"], ["Accommodation available"], 95),
    makePlace("Road trip", ["Car"], ["Sunrise view"], 35),
    makePlace("Unknown travel time", ["Boat"], ["Sunrise view"], null),
    makePlace("Sunset beach", ["Boat"], ["Sunset view"], 28),
  ];
  const filters = {
    ...defaultDiscoveryFilters,
    access: ["motorcycle", "boat"],
    assets: ["sunrise-view", "accommodation-available"],
    minimum: 10,
  };
  assert.equal(discoveryFilterCount(filters), 5);
  assert.deepEqual(
    applyDiscoveryFilters(places, filters).map(({ title }) => title),
    ["Near lagoon", "Far beach"],
  );
  assert.deepEqual(
    applyDiscoveryFilters(places, { ...filters, maximum: 60 }).map(
      ({ title }) => title,
    ),
    ["Near lagoon"],
  );
  assert.equal(
    applyDiscoveryFilters(places, {
      ...defaultDiscoveryFilters,
      descending: true,
    }).at(-1)?.title,
    "Unknown travel time",
  );
});

test("Explorer+ filters only use the metadata visible to the current visitor", () => {
  const data = [
    {
      id,
      slug: "member-beach",
      title: "Member beach",
      vip_content: true,
      assets: ["Accommodation available"],
      accessibility: ["Boat"],
      travel_minutes: 20,
      rating_average: 5,
      rating_count: 6,
      published_at: "2026-12-04T00:00:00Z",
    },
  ];
  const publicPlace = publicPlaceSchema.parse(data[0]);
  const memberPlaces = memberPlacesSchema.parse({ data }).data;
  const premium = { ...defaultDiscoveryFilters, explorerPlus: true };
  assert.equal(applyDiscoveryFilters([publicPlace], premium).length, 1);
  assert.equal(publicPlace.rating_average, null);
  assert.equal(publicPlace.published_at, null);
  const amenities = { ...premium, assets: ["accommodation-available"] };
  assert.equal(applyDiscoveryFilters([publicPlace], amenities).length, 0);
  assert.equal(applyDiscoveryFilters(memberPlaces, amenities).length, 1);
});

test("Travel times of an hour or more use hours and minutes", () => {
  assert.equal(legDuration(59), "59 min");
  assert.equal(legDuration(60), "1 hr");
  assert.equal(legDuration(80), "1 hr 20 min");
  assert.equal(legDuration(45, 80), "45 min – 1 hr 20 min");
});

test("legacy boat access and published multi-leg trips only total known moving times", () => {
  const guide = {
    boat_required: true,
    journey_start: "Town",
    departure_port: "Wharf",
    road_minutes: 25,
    boat_minutes: 20,
    latitude: null,
    longitude: null,
    access_points: [],
  };
  assert.deepEqual(
    journeyLegs(guide, "Cove").map(({ mode, from, to }) => [mode, from, to]),
    [
      ["Road", "Town", "Wharf"],
      ["Boat", "Wharf", "Cove"],
    ],
  );
  assert.deepEqual(journeyTotal(journeyLegs(guide, "Cove")), {
    min: 45,
    max: 45,
  });
  assert.equal(
    journeyTotal(journeyLegs({ ...guide, boat_minutes: null }, "Cove")),
    null,
  );
  assert.deepEqual(
    journeyTotal([
      {
        mode: "Boat",
        from: "Wharf",
        to: "Landing",
        minutes: 15,
        max_minutes: 25,
        wait_minutes: 30,
      },
      { mode: "Walk", from: "Landing", to: "Cove", minutes: 10 },
    ]),
    { min: 25, max: 35 },
  );
});

test("guide text preserves readable paragraphs without executing rich HTML", () => {
  const result = guideText(
    "<p>Swim &amp; explore.</p><script>alert(1)</script><style>body{color:red}</style><ul><li>Bring water</li><li>Take a boat &#x1f6a4;</li></ul>",
  );
  assert.match(result, /Swim & explore\./);
  assert.match(result, /• Bring water\n• Take a boat 🚤/);
  assert.doesNotMatch(result, /alert|color:red|<\/?[a-z]/i);
  assert.doesNotThrow(() => guideText("&#99999999;"));
});

test("member catalog card fields survive decoding and stay out of public summaries", () => {
  const [place] = memberPlacesSchema.parse({
    data: [
      {
        id,
        slug: "member-place",
        title: "Member place",
        vip_content: true,
        travel_minutes: 25,
        accessibility: ["Boat"],
        place_media: [photo],
        place_details: { latitude: 9, longitude: 118 },
      },
    ],
  }).data;
  assert.equal(place.title, "Member place");
  assert.equal("place_details" in place, false);
  assert.deepEqual(place.place_media, [photo]);
  assert.equal(place.travel_minutes, 25);
  assert.deepEqual(place.accessibility, ["Boat"]);
  assert.match(publicPhotos(place)[0].source, /^\/api\/previews\//);
  const [empty, galleryOnly, failed] = memberPlacesSchema.parse({
    data: [
      { ...place, preview_id: undefined, place_media: [] },
      {
        ...place,
        preview_id: undefined,
        place_media: [{ ...photo, kind: "gallery" }],
      },
      {
        ...place,
        preview_id: undefined,
        place_media: [{ ...photo, media: null }],
      },
    ],
  }).data;
  for (const missingCover of [empty, galleryOnly, failed]) {
    assert.deepEqual(publicPhotos(missingCover), []);
  }
  const anonymous = publicPlaceSchema.parse(place);
  assert.equal(anonymous.title, "Explorer+ destination");
  assert.equal(anonymous.travel_minutes, null);
  assert.deepEqual(anonymous.accessibility, []);
  assert.deepEqual(anonymous.place_media, []);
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
test("category covers reuse the published photo without a delivery resize", () => {
  const origin = "https://api.example.com";
  assert.equal(
    publicImageUrl(
      `/api/media/${mediaId}/?width=256&v=2&token=ignored`,
      origin,
      160,
      3,
      true,
    ),
    `${origin}/api/media/${mediaId}/?v=2`,
  );
  assert.equal(
    publicImageUrl("/original/photos/beach.jpg", origin, 160, 3, true),
    `${origin}/original/photos/beach.jpg`,
  );
  assert.equal(
    new URL(
      publicImageUrl(`/api/previews/${mediaId}/`, origin, 160, 3, true)!,
    ).searchParams.get("width"),
    "640",
  );
  assert.equal(
    publicImageUrl("https://foreign.example/image.jpg", origin, 160, 3, true),
    null,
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

test("high-density initial cards share a sharp variant while zoom keeps the largest photo", () => {
  for (const density of [2.625, 3, 3.5]) {
    assert.equal(preparedWidth(430, displayPhotoDensity(density, false)), 1080);
    assert.equal(
      preparedWidth(430 * 1.5, displayPhotoDensity(density, true)),
      1920,
    );
  }
  assert.equal(preparedWidth(320, displayPhotoDensity(2, false)), 640);
});
