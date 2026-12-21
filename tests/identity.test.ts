import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { accountSchema } from "../src/lib/api/account";
import { ApiError, createApiClient } from "../src/lib/api/client";
import {
  googleCallbackUrl,
  parseAuthCallback,
  stageAuthCallback,
  takeAuthCallback,
} from "../src/lib/auth/callback";
import {
  isPublicDestinationFile,
  galleryFreshTime,
  protectedImageLocation,
  signedPhotoCacheKey,
} from "../src/lib/media/protected-image";

test("only verified public destination files may persist across restarts", () => {
  const origin = "https://project.supabase.co";
  const file =
    origin + "/storage/v1/object/public/destination-public/photo.webp";
  assert.equal(isPublicDestinationFile(file, origin), true);
  for (const other of [
    file.replace("project.", "other."),
    file + "?token=short-lived",
    file.replace("destination-public", "destination-private"),
    origin +
      "/storage/v1/object/sign/destination-private/photo.webp?token=short-lived",
    origin + "/api/previews/place/",
    "invalid",
  ]) {
    assert.equal(isPublicDestinationFile(other, origin), false);
  }
});

test("private photos reuse memory only for the same owner, media and rendition", () => {
  const origin = "https://project.supabase.co";
  const url =
    origin +
    "/storage/v1/object/sign/destination-private/1080/photo.webp?token=first";
  const key = signedPhotoCacheKey(url, "owner:photo", origin);
  assert.ok(key && !key.includes("token"));
  assert.equal(
    signedPhotoCacheKey(url.replace("first", "second"), "owner:photo", origin),
    key,
  );
  assert.notEqual(signedPhotoCacheKey(url, "other:photo", origin), key);
  assert.notEqual(
    signedPhotoCacheKey(url.replace("1080", "1920"), "owner:photo", origin),
    key,
  );
  assert.equal(
    signedPhotoCacheKey(url, "owner:photo", "https://other.supabase.co"),
    undefined,
  );
  assert.equal(
    signedPhotoCacheKey(
      origin + "/storage/v1/object/public/destination-public/photo.webp",
      "owner:photo",
      origin,
    ),
    undefined,
  );
});

test("an open carousel refreshes private links before the 60-second deadline", () => {
  assert.equal(galleryFreshTime(undefined, 1_000_000), 20_000);
  assert.equal(galleryFreshTime(1000, 2500), 43_500);
  assert.equal(galleryFreshTime(1000, 45_999), 1);
  assert.equal(galleryFreshTime(1000, 46_000), 0);
  assert.equal(galleryFreshTime(1000, 71_000), 0);
});
import { handleSessionCache } from "../src/lib/query/session-cache";

const owner = "2d798c2a-f337-4bbd-8b31-136448200ca7";
const other = "630e74bd-546f-4243-8d80-ccff4fb14993";

test("the owner-scoped API retries a 401 only once with the recovered token", async () => {
  const bearers: string[] = [];
  let recoveries = 0;
  const api = createApiClient({
    baseUrl: "https://example.com",
    getToken: async (requestedOwner) =>
      requestedOwner === owner ? "old-token" : null,
    recoverToken: async (requestedOwner, token) => {
      recoveries++;
      assert.equal(requestedOwner, owner);
      assert.equal(token, "old-token");
      return "new-token";
    },
    fetcher: async (_, init) => {
      bearers.push(new Headers(init?.headers).get("authorization") ?? "");
      return new Response(null, { status: 401 });
    },
  });
  for (const id of [owner, other]) {
    await assert.rejects(
      api.get("/api/v1/me/", accountSchema, { auth: "required", owner: id }),
      (error) => error instanceof ApiError && error.status === 401,
    );
  }
  assert.deepEqual(bearers, ["Bearer old-token", "Bearer new-token"]);
  assert.equal(recoveries, 1);
});

test("same-owner SDK events retain private data and account switching removes it", () => {
  const client = new QueryClient();
  const guide = ["account", owner, "premium-place", "id"];
  const discovery = ["account", owner, "premium-discovery", "summary", "id"];
  const publicBrowse = ["public", "places"];
  client.setQueryData(guide, { title: "Private guide" });
  client.setQueryData(discovery, { title: "Member place" });
  client.setQueryData(publicBrowse, ["Public preview"]);
  handleSessionCache(client, "SIGNED_IN", owner, owner);
  assert.deepEqual(client.getQueryData(guide), { title: "Private guide" });
  assert.deepEqual(client.getQueryData(discovery), { title: "Member place" });
  handleSessionCache(client, "SIGNED_IN", owner, other);
  assert.equal(client.getQueryData(guide), undefined);
  assert.equal(client.getQueryData(discovery), undefined);
  assert.deepEqual(client.getQueryData(publicBrowse), ["Public preview"]);
  client.clear();
});

test("native callback parsing refuses credentials, foreign URLs, duplicate fields and fragments", () => {
  const query = `?flow=${owner}&sb_flow_id=flow-123456&code=temporary-code`;
  const callback = googleCallbackUrl + query;
  assert.equal(stageAuthCallback(callback), true);
  assert.deepEqual(takeAuthCallback(), {
    nonce: owner,
    flowId: "flow-123456",
    code: "temporary-code",
  });
  assert.equal(takeAuthCallback(), null);
  for (const value of [
    callback + "#access_token=unsafe",
    callback + "&refresh_token=unsafe",
    callback + "&flow=" + other,
    callback + "&code=duplicate",
    "https://unlockparadise.ph/auth/callback" + query,
    googleCallbackUrl + "?code=missing-flow",
  ])
    assert.equal(parseAuthCallback(value), null);
});

test("protected media stops at the shared API and validates the storage destination", async () => {
  const storage = "https://project.supabase.co";
  const location =
    storage +
    "/storage/v1/object/sign/destination-private/cover.webp?token=short-lived";
  const api = createApiClient({
    baseUrl: "https://example.com",
    getToken: async () => "account-token",
    fetcher: async (url, init) => {
      assert.equal(url, `https://example.com/api/media/${owner}/?width=640`);
      assert.equal(init?.redirect, "manual");
      assert.equal(
        new Headers(init?.headers).get("authorization"),
        "Bearer account-token",
      );
      return new Response(null, {
        status: 307,
        headers: { Location: location },
      });
    },
  });
  assert.equal(
    protectedImageLocation(
      await api.getMediaLocation(owner, 640, owner),
      storage,
    ),
    location,
  );
  for (const value of [
    location.replace(storage, "https://example.com"),
    location.replace("destination-private", "profile-private"),
    location.replace("/sign/", "/public/"),
    location + "&token=duplicate",
    location.replace("?token=short-lived", ""),
  ])
    assert.equal(protectedImageLocation(value, storage), null);
});
