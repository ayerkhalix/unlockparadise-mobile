import assert from "node:assert/strict";
import test from "node:test";
import { accountPlaceDetailSchema } from "../src/lib/api/places";
import {
  destinationGuide,
  guideCategory,
  savedMapAction,
} from "../src/lib/media/destination-guide";
import { guideLines } from "../src/lib/media/guide-text";

function destination(
  description?: string,
  detail: Record<string, unknown> = {},
) {
  return accountPlaceDetailSchema.parse({
    data: {
      id: "a68a1305-ce17-4520-9154-b1ea91d29292",
      slug: "sample-destination",
      title: "Sample destination",
      vip_content: false,
      travel_minutes: 20,
      accessibility: ["Car", "Hike"],
      assets: ["Sunrise view"],
      place_details: {
        latitude: null,
        longitude: null,
        description,
        ...detail,
      },
    },
  }).data;
}

test("published hiking language wins over a numeric fallback and guide links stay actionable", () => {
  const place = destination(
    '<strong>Must knows:</strong><ul><li>Hike Time - 1 - 2 Hrs</li><li>Difficulty - 3/9 easy</li><li>Access Point - <a href="https://maps.example.org/start?a=1&amp;b=2">Trailhead</a></li></ul><p>Bring water.</p><p>Hiked by <a href="https://www.instagram.com/travelphotos/">Travel Photos</a></p>',
    { hike_minutes: 46, travel_notes: "Bring water." },
  );
  const result = destinationGuide(place, place.place_details, "mountain-hikes");
  assert.deepEqual(
    result.facts.map(({ kind, text }) => [kind, text]),
    [
      ["hike", "1 - 2 Hrs"],
      ["difficulty", "3/9 easy"],
      ["travel", "20 min"],
    ],
  );
  assert.equal(
    result.visit[0].links[0].url,
    "https://maps.example.org/start?a=1&b=2",
  );
  assert.equal(result.visit[1].kind, "transport");
  assert.deepEqual(
    result.notes.map(({ text }) => text),
    ["Bring water."],
  );
  assert.equal(result.credits[0].text, "Travel Photos");
  assert.equal(result.highlights[0].text, "Sunrise view");
});

test("missing labels are hidden and facts with equal values keep their meaning", () => {
  const place = destination(
    "Access Point -\nGuide Fee - 400\nHike Time - 20 min\nAn unusual note",
    {
      travel_notes: "Walk through the gate with your guide.",
    },
  );
  const result = destinationGuide(place, place.place_details, "others");
  assert.deepEqual(
    result.facts.map(({ kind, text }) => [kind, text]),
    [
      ["guideFee", "400"],
      ["hike", "20 min"],
      ["travel", "20 min"],
    ],
  );
  assert(!result.visit.some(({ kind }) => kind === "access"));
  assert.equal(result.about[0].text, "An unusual note");
  assert.equal(result.notes[0].text, "Walk through the gate with your guide.");
  assert.equal(
    guideCategory([{ categories: { slug: "coffee", name: "Coffee" } }]),
    "coffee",
  );
});

test("social controls come from saved URLs and unsafe markup stays out", () => {
  const source = `<script><a href="https://example.org/hidden">hidden</a></script>
  <p>Follow their socials!</p><li>FB / <a href="https://facebook.com/sample">Sample page</a></li>
  <li>IG / <a href='https://www.instagram.com/sample/'>sample</a></li>
  <p><a href="javascript:alert(1)">Opening notes</a></p>
  <p><a href="https://secret@example.org/">Contact</a> or https://example.org/info.</p>`;
  const place = destination(source);
  const result = destinationGuide(place, place.place_details, "coffee");
  assert.deepEqual(
    result.socialLinks.map(({ label, links }) => [label, links[0].url]),
    [
      ["Facebook", "https://facebook.com/sample"],
      ["Instagram", "https://www.instagram.com/sample/"],
    ],
  );
  assert.equal(result.about[0].text, "Opening notes");
  assert.deepEqual(result.about[0].links, []);
  assert.deepEqual(
    result.about[1].links.map(({ url }) => url),
    ["https://example.org/info"],
  );
  assert(!guideLines(source).some(({ text }) => text.includes("hidden")));
});

test("empty fields stay empty and long unrecognized guide copy survives", () => {
  const base = destination();
  const place = {
    ...base,
    travel_minutes: null,
    accessibility: [],
    assets: [],
  };
  const model = destinationGuide(place, place.place_details);
  assert(Object.values(model).every((section) => section.length === 0));

  const paragraphs = Array.from(
    { length: 70 },
    (_, index) =>
      `Observation ${index + 1}. Please follow the information posted at the visitor entrance.`,
  );
  const long = destination("<p>" + paragraphs.join("</p><p>") + "</p>");
  assert.deepEqual(
    destinationGuide(long, long.place_details).about.map(({ text }) => text),
    paragraphs,
  );
});

test("only real, saved map links get a clearer access action", () => {
  const item = {
    kind: "access",
    label: "Access point",
    text: "Click Here",
  } as const;
  assert.equal(savedMapAction({ ...item, links: [] }), undefined);
  assert.equal(
    savedMapAction({
      ...item,
      links: [{ label: "Click Here", url: "https://maps.app.goo.gl/example" }],
    }),
    "View access point",
  );
  assert.equal(
    savedMapAction({
      ...item,
      links: [
        { label: "Click Here", url: "https://maps.app.goo.gl.example.org/" },
      ],
    }),
    undefined,
  );
  assert.equal(
    savedMapAction({
      ...item,
      kind: "boarding",
      text: "Real wharf",
      links: [{ label: "Real wharf", url: "https://maps.app.goo.gl/example" }],
    }),
    undefined,
  );
});
