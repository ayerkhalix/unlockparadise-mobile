import test from "node:test";
import assert from "node:assert/strict";
import { ApiError, createApiClient } from "../src/lib/api/client";
import { accountSchema, updateDisplayName } from "../src/lib/api/account";
import {
  applyBucketlistRemovals,
  getCollection,
  setCollectionPlace,
  undoRemoval,
  type CollectionEntry,
} from "../src/lib/api/collections";
import {
  emptyTravelAnswers,
  getTraveler,
  interestKeys,
  saveTraveler,
  travelerTitle,
} from "../src/lib/api/traveler";
import names from "../src/lib/api/traveler-identities.json";

const owner = "c45c0646-e9c0-426b-9ccf-aa60fe70c7df";
const other = "01c41654-067f-445a-835a-ac284b1bd103";
const id = "7a1eb7fa-682d-45fc-b909-2ace626565cb";
test("the profile accepts an existing account and only writes the display name", async () => {
  const legacy = {
    id: owner,
    display_name: "Explorer",
    terms_accepted_at: null,
    featured_place_id: id,
  };
  const profile = accountSchema.parse({
    data: legacy,
    access: { premium: true },
  });
  assert.equal(profile.data.display_name, "Explorer");
  assert.equal("featured_place_id" in profile.data, false);

  const api = createApiClient({
    baseUrl: "https://example.test",
    getToken: async (requested) => (requested === owner ? "access" : null),
    fetcher: async (url, request) => {
      assert.equal(String(url), "https://example.test/api/v1/me/");
      assert.equal(request?.method, "PATCH");
      assert.deepEqual(JSON.parse(String(request?.body)), {
        display_name: "New name",
      });
      return Response.json({ data: { ...legacy, display_name: "New name" } });
    },
  });
  const signal = new AbortController().signal;
  assert.deepEqual(
    (await updateDisplayName(api, owner, "New name", signal)).data,
    {
      display_name: "New name",
    },
  );
  await assert.rejects(
    updateDisplayName(api, other, "New name", signal),
    (error) => error instanceof ApiError && error.status === 401,
  );
});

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

test("confirmed Bucketlist removals preserve other rows and existing Portfolio visits", () => {
  const first: CollectionEntry = {
    place_id: id,
    saved_at: "2026-11-16",
    visited_at: "2026-11-17",
    place: null,
  };
  const second = { ...first, place_id: "1d179c49-3c34-4795-863e-9cfe409bd7e4" };
  const rows = [first, second];
  const confirmed = new Set([id]);

  const bucketlist = applyBucketlistRemovals(rows, "bucketlist", confirmed);
  assert.deepEqual(bucketlist, [second]);
  assert.equal(bucketlist[0], second);

  const portfolio = applyBucketlistRemovals(rows, "portfolio", confirmed);
  assert.deepEqual(portfolio, [{ ...first, saved_at: null }, second]);
  assert.equal(portfolio[1], second);
  assert.equal(first.saved_at, "2026-11-16");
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

test("the quiz saves or skips through the versioned traveler endpoint", async () => {
  const picks = { ...emptyTravelAnswers, interests: ["beach" as const] };
  const calls: object[] = [];
  const api = createApiClient({
    baseUrl: "https://example.test",
    getToken: async (requested) => {
      assert.equal(requested, owner);
      return "access";
    },
    fetcher: async (url, options) => {
      assert.equal(url, "https://example.test/api/v1/traveler/");
      assert.equal(options?.method, "PUT");
      assert.equal(
        new Headers(options?.headers).get("authorization"),
        "Bearer access",
      );
      const request = JSON.parse(String(options?.body));
      calls.push(request);
      return Response.json({
        data: {
          user_id: owner,
          ...(request.op === "skip" ? emptyTravelAnswers : picks),
          status: request.op === "skip" ? "skipped" : "completed",
          version: request.version + 1,
        },
      });
    },
  });
  assert.equal((await saveTraveler(api, owner, 3, "skip"))?.status, "skipped");
  assert.equal((await saveTraveler(api, owner, 4, picks))?.status, "completed");
  assert.deepEqual(calls, [
    { op: "skip", version: 3 },
    { op: "complete", version: 4, answers: picks },
  ]);
});
