import test from "node:test";
import assert from "node:assert/strict";
import { ApiError, createApiClient } from "../src/lib/api/client";
import {
  getCollection,
  setCollectionPlace,
  undoRemoval,
} from "../src/lib/api/collections";
import {
  getTraveler,
  interestKeys,
  travelerTitle,
} from "../src/lib/api/traveler";
import names from "../src/lib/api/traveler-identities.json";

const owner = "c45c0646-e9c0-426b-9ccf-aa60fe70c7df";
const other = "01c41654-067f-445a-835a-ac284b1bd103";
const id = "7a1eb7fa-682d-45fc-b909-2ace626565cb";

test("collections strip private excess fields and send one versioned operation for the current owner", async () => {
  const sent: { url: string; request?: RequestInit }[] = [];
  const api = createApiClient({
    baseUrl: "https://example.test",
    getToken: async (requested) =>
      requested === owner ? "owner-access" : null,
    fetcher: async (url, request) => {
      sent.push({ url: String(url), request });
      if (request?.method === "POST")
        return Response.json({ data: { saved: false, visited: true } });
      return Response.json({
        data: [
          {
            place_id: id,
            saved_at: "2026-11-16",
            visited_at: "2026-11-17",
            user_id: owner,
            place: {
              id,
              title: "Cove",
              area: "",
              category: "",
              image: null,
              vip: true,
              coordinates: [1, 2],
            },
          },
        ],
      });
    },
  });
  const [entry] = (await getCollection(api, owner, "bucketlist")).data;
  assert.deepEqual(entry.place, {
    id,
    title: "Cove",
    area: "",
    category: "",
    image: null,
    vip: true,
  });
  assert.equal("user_id" in entry, false);
  assert.deepEqual(undoRemoval("portfolio", entry), ["visit", "save"]);
  assert.deepEqual((await setCollectionPlace(api, owner, id, "visit")).data, {
    saved: false,
    visited: true,
  });
  assert.equal(sent[1].url, "https://example.test/api/v1/portfolio/");
  assert.equal(
    new Headers(sent[1].request?.headers).get("authorization"),
    "Bearer owner-access",
  );
  assert.deepEqual(JSON.parse(String(sent[1].request?.body)), {
    place_id: id,
    op: "visit",
  });
  await assert.rejects(
    setCollectionPlace(api, other, id, "save"),
    (error) => error instanceof ApiError && error.status === 401,
  );
  assert.equal(sent.length, 2);
});

test("photo uploads target only the fixed endpoint and never replay an ambiguous write", async () => {
  let calls = 0;
  const body = new FormData();
  body.append("file", new Blob(["photo"], { type: "image/png" }), "test.png");
  const api = createApiClient({
    baseUrl: "https://example.test",
    getToken: async () => "access",
    recoverToken: async () => "other-access",
    fetcher: async (url, request) => {
      calls++;
      assert.equal(url, "https://example.test/api/profile/photo/");
      assert.equal(request?.body, body);
      assert.equal(new Headers(request?.headers).has("content-type"), false);
      assert.equal(request?.redirect, "error");
      return new Response(null, { status: 401 });
    },
  });
  await assert.rejects(
    api.uploadProfilePhoto(body, { parse: (value) => value }, owner),
  );
  assert.equal(calls, 1);
});

test("the traveler labels cover every website combination and a mismatched account is rejected", async () => {
  for (let mask = 1; mask <= 63; mask++) {
    const interests = interestKeys.filter((_, index) => mask & (1 << index));
    assert.equal(
      travelerTitle(interests.reverse()),
      names[String(mask) as keyof typeof names],
    );
  }
  const api = createApiClient({
    baseUrl: "https://example.test",
    getToken: async () => "access",
    fetcher: async () =>
      Response.json({
        data: {
          user_id: other,
          interests: ["beach"],
          pace: null,
          style: null,
          companion: null,
          public_badges: false,
          status: "completed",
          version: 2,
        },
      }),
  });
  await assert.rejects(
    getTraveler(api, owner),
    (error) => error instanceof ApiError && error.status === 403,
  );
});
