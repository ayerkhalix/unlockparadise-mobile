import assert from "node:assert/strict";
import test from "node:test";
import { createApiClient } from "../src/lib/api/client";
import {
  getReviews,
  reportReview,
  reviewRating,
  saveReview,
} from "../src/lib/api/reviews";

test("destination ratings use rated, published reviews only", () => {
  assert.deepEqual(
    reviewRating([
      { status: "approved", rating: 2 },
      { status: "approved", rating: 5 },
      { status: "approved", rating: 0 },
      { status: "pending", rating: 5 },
      { status: "rejected", rating: 1 },
    ]),
    { average: 3.5, count: 2 },
  );
  assert.equal(reviewRating([{ status: "pending", rating: 5 }]), null);
});
import { guideText } from "../src/lib/media/guide-text";

const owner = "a14f7d31-5aee-4f8b-9812-d63c2c0a28a7";
const stranger = "b2176306-ea8a-4229-9f8a-23f88123f2bc";
const place = "73e6bdcb-05d3-4457-b95e-2ef4aa10d901";
const id = "7d28bba9-a8c8-444a-a226-8bd319d2bfad";
const version = "2026-11-16T16:00:00.123456+00:00";
const row = {
  id,
  user_id: owner,
  title: "Cove visit",
  body: "<strong>Bring water.</strong>",
  author_name: "Explorer",
  rating: 4,
  status: "pending",
  updated_at: version,
  created_at: version,
};

test("the consumer feed retains the owner's pending review and excludes other moderation rows", async () => {
  const api = createApiClient({
    baseUrl: "https://api.example.com",
    getToken: async (value) => (value === owner ? "owner-token" : null),
    fetcher: async (url, init) => {
      assert.equal(new URL(String(url)).searchParams.get("place_id"), place);
      assert.equal(
        new Headers(init?.headers).get("authorization"),
        "Bearer owner-token",
      );
      return Response.json({
        data: [
          row,
          { ...row, user_id: stranger, status: "rejected" },
          { ...row, user_id: null, status: "approved" },
        ],
      });
    },
  });
  const loaded = await getReviews(api, owner, place);
  assert.deepEqual(
    loaded.map(({ user_id, status }) => [user_id, status]),
    [
      [owner, "pending"],
      [null, "approved"],
    ],
  );
});

test("review edits keep unchanged website formatting and send the original version", async () => {
  const written: Record<string, unknown>[] = [];
  const api = createApiClient({
    baseUrl: "https://api.example.com",
    getToken: async () => "owner-token",
    fetcher: async (url, init) => {
      written.push(JSON.parse(String(init?.body)));
      assert.equal(new URL(String(url)).pathname, `/api/v1/reviews/${id}/`);
      assert.equal(init?.method, "PATCH");
      return Response.json({ data: { id, status: "pending" } });
    },
  });
  const original = guideText(row.body);
  await saveReview(
    api,
    owner,
    place,
    { rating: 5, title: "Cove visit", body: original },
    row,
  );
  await saveReview(
    api,
    owner,
    place,
    { rating: 4, title: "Cove visit", body: "Water & snacks\n<bags>" },
    row,
  );
  assert.deepEqual(
    written.map(({ body, updated_at }) => [body, updated_at]),
    [
      [row.body, version],
      ["Water &amp; snacks<br>&lt;bags&gt;", version],
    ],
  );
});

test("review reports send only the reference and supplied explanation to the shared support intake", async () => {
  const api = createApiClient({
    baseUrl: "https://api.example.com",
    getToken: async () => "owner-token",
    fetcher: async (url, init) => {
      assert.equal(new URL(String(url)).pathname, "/api/v1/contact/");
      assert.deepEqual(JSON.parse(String(init?.body)), {
        name: "Explorer",
        email: "traveler@example.com",
        topic: "Other",
        message: `Destination review report\nReview reference: ${id}\n\nPlease check the content.`,
      });
      return Response.json({ message: "Received." }, { status: 201 });
    },
  });
  await reportReview(
    api,
    owner,
    "Explorer",
    "traveler@example.com",
    id,
    " Please check the content. ",
  );
});
