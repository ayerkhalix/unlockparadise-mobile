import assert from "node:assert/strict";
import { test } from "node:test";
import { destinationSharePayload } from "../src/lib/destination-share";
import { ApiError, createApiClient } from "../src/lib/api/client";
import { readPublicPlaceSummary } from "../src/lib/api/places";
import { classifyLink } from "../src/lib/startup/intent";

const id = "299aa6ce-6db7-473d-8742-0c672f37d353";
const origin = "https://www.unlockparadise.ph";
const url = `${origin}/place/${id}/`;

test("native sharing emits only the opaque link and keeps the existing destination intent", () => {
  assert.deepEqual(destinationSharePayload(origin, id, "ios"), { url });
  assert.deepEqual(destinationSharePayload(origin, id, "android"), {
    message: url,
  });
  for (const host of [
    origin,
    "https://unlockparadise.ph",
    "https://unlockparadise-staging.vercel.app",
  ]) {
    assert.deepEqual(classifyLink(`${host}/place/${id}/`), {
      kind: "destination",
      route: `/place/${id}`,
    });
  }
  assert.equal(classifyLink(`https://example.org/place/${id}/`).kind, "map");
});

test("invalid IDs and non-public origins cannot enter the share sheet", () => {
  assert.throws(() =>
    destinationSharePayload(origin, "destination-name", "android"),
  );
  assert.throws(() => destinationSharePayload("http://localhost", id, "ios"));
});

test("a cold guest link resolves the exact public Browse destination and photos without credentials", async () => {
  const preview = {
    id,
    slug: "shared-beach",
    title: "Shared Beach",
    vip_content: false,
  };
  const photoId = "49ba5f1d-75fb-4257-89d2-3d8c8310d541";
  const calls: string[] = [];
  const api = createApiClient({
    baseUrl: origin,
    getToken: async () => assert.fail("Guest previews must never read a token"),
    fetcher: async (input, init) => {
      const request = new URL(String(input));
      calls.push(request.pathname);
      assert.equal(new Headers(init?.headers).has("Authorization"), false);
      if (request.pathname === `/api/v1/places/${id}/`)
        return Response.json(
          { data: preview, access: "restricted" },
          { status: 403 },
        );

      assert.equal(request.searchParams.get("search"), preview.title);
      return Response.json({
        data: [
          { ...preview, id: "f6402934-468e-43a1-963e-778dd95b1343" },
          {
            ...preview,
            place_media: [
              {
                kind: "hero",
                position: 0,
                media: { id: photoId, status: "approved" },
              },
            ],
            place_details: { latitude: 11.1, longitude: 119.2 },
          },
        ],
      });
    },
  });
  const summary = await readPublicPlaceSummary(api, id);
  assert.deepEqual(calls, [`/api/v1/places/${id}/`, "/api/v1/places/"]);
  assert.equal(summary.id, id);
  assert.equal(summary.place_media[0]?.media?.id, photoId);
  assert.equal("place_details" in summary, false);
});

test("a locked public link preserves anonymity and the authenticated reader still rejects 403", async () => {
  const api = createApiClient({
    baseUrl: origin,
    getToken: async () => "test-bearer-token",
    fetcher: async (input) => {
      assert.equal(new URL(String(input)).pathname, `/api/v1/places/${id}/`);
      return Response.json(
        {
          data: {
            id,
            slug: id,
            title: "Private destination",
            place_details: { latitude: 11.1 },
          },
          access: "restricted",
        },
        { status: 403 },
      );
    },
  });
  const summary = await readPublicPlaceSummary(api, id);
  assert.equal(summary.vip_content, true);
  assert.equal(summary.title, "Explorer+ destination");
  assert.equal("place_details" in summary, false);
  await assert.rejects(
    api.get(
      `/api/v1/places/${id}/`,
      { parse: (value) => value },
      { auth: "required", owner: "test-owner" },
    ),
    (error) => error instanceof ApiError && error.status === 403,
  );
});
