import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { createApiClient, ApiError } from "../src/lib/api/client";
import { validateApiOrigin } from "../src/lib/api/config";
import { createSecureStorage } from "../src/lib/auth/secure-storage";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { handleSessionCache } from "../src/lib/query/session-cache";
import {
  classifyLink,
  emptyWelcome,
  parseWelcome,
  resolveStartup,
} from "../src/lib/startup/intent";

test("native registration uses the shared signup contract without creating a session", async () => {
  const origin = "https://api.example.com";
  const acknowledgement = z.object({ message: z.string() });
  const payload = {
    email: "traveler@example.test",
    password: "example-passphrase",
    confirm_password: "example-passphrase",
    terms: true,
  } as const;
  let calls = 0;
  const client = createApiClient({
    baseUrl: origin,
    getToken: async () => assert.fail("Registration must omit auth"),
    fetcher: (async (url, options) => {
      assert.equal(url, `${origin}/api/auth/join/`);
      assert.equal(options?.method, "POST");
      assert.equal(options?.credentials, "omit");
      assert.equal(options?.redirect, "error");
      const headers = new Headers(options?.headers);
      assert.equal(headers.get("origin"), origin);
      assert.equal(headers.get("content-type"), "application/json");
      assert.equal(headers.has("authorization"), false);
      assert.deepEqual(JSON.parse(String(options?.body)), payload);
      return ++calls === 1
        ? Response.json({
            message: "Check your email to confirm your account.",
          })
        : Response.json({ error: "Too many requests" }, { status: 429 });
    }) as typeof fetch,
  });
  assert.deepEqual(await client.registerEmail(acknowledgement, payload), {
    message: "Check your email to confirm your account.",
  });
  await assert.rejects(client.registerEmail(acknowledgement, payload), {
    status: 429,
  });
  assert.equal(calls, 2);
});

test("public reads omit authentication and validate their result", async () => {
  let calls = 0;
  const client = createApiClient({
    baseUrl: "https://api.example.com",
    getToken: async () => {
      calls++;
      return "private-token";
    },
    fetcher: async (url, init) => {
      assert.equal(url, "https://api.example.com/api/v1/maps/");
      assert.equal(new Headers(init?.headers).has("authorization"), false);
      assert.equal(init?.credentials, "omit");
      assert.equal(init?.redirect, "error");
      return Response.json({ areas: [] });
    },
  });
  assert.deepEqual(
    await client.get("/api/v1/maps/", z.object({ areas: z.array(z.string()) })),
    { areas: [] },
  );
  assert.equal(calls, 0);
});

test("session restoration preserves a public loading observer while sign-out removes account data", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let finish!: (value: string[]) => void;
  const result = new Promise<string[]>((resolve) => {
    finish = resolve;
  });
  const observer = new QueryObserver(client, {
    queryKey: ["public", "map-metadata"],
    queryFn: () => result,
  });
  const states: string[] = [];
  const unsubscribe = observer.subscribe((state) => states.push(state.status));
  handleSessionCache(client, "INITIAL_SESSION");
  finish(["Palawan"]);
  await observer.refetch();
  assert.equal(observer.getCurrentResult().status, "success");
  assert.deepEqual(observer.getCurrentResult().data, ["Palawan"]);
  assert.ok(states.includes("success"));
  client.setQueryData(["account", "old-owner", "profile"], { name: "Private" });
  handleSessionCache(client, "SIGNED_OUT");
  assert.equal(
    client.getQueryData(["account", "old-owner", "profile"]),
    undefined,
  );
  assert.deepEqual(client.getQueryData(["public", "map-metadata"]), [
    "Palawan",
  ]);
  unsubscribe();
  client.clear();
});
test("private API reads require a token and never accept another origin/path", async () => {
  let requests = 0;
  const client = createApiClient({
    baseUrl: "https://api.example.com",
    getToken: async () => "scoped-token",
    fetcher: async (_, init) => {
      requests++;
      assert.equal(
        new Headers(init?.headers).get("authorization"),
        "Bearer scoped-token",
      );
      return Response.json({ ok: true });
    },
  });
  await client.get("/api/v1/me/", z.object({ ok: z.boolean() }), {
    auth: "required",
  });
  for (const path of [
    "https://evil.example/api/v1/me/",
    "//evil.example/api/v1/me/",
    "/api/v1/\nme",
    "/admin/",
    "/api/v1/../payments/",
    "/api/v1/%2e%2e/payments/",
  ])
    await assert.rejects(client.get(path, z.unknown(), { auth: "required" }));
  assert.equal(requests, 1);
  const anonymous = createApiClient({ baseUrl: "https://api.example.com" });
  await assert.rejects(
    anonymous.get("/api/v1/me/", z.unknown(), { auth: "required" }),
    (e: unknown) => e instanceof ApiError && e.status === 401,
  );
});
test("API errors, response shapes, timeout, and caller cancellation remain observable", async () => {
  const denied = createApiClient({
    baseUrl: "https://api.example.com",
    fetcher: async () =>
      Response.json({ error: "secret provider diagnostics" }, { status: 403 }),
  });
  await assert.rejects(
    denied.get("/api/v1/maps/", z.unknown()),
    (e: unknown) =>
      e instanceof ApiError &&
      e.status === 403 &&
      !e.message.includes("secret"),
  );
  const invalid = createApiClient({
    baseUrl: "https://api.example.com",
    fetcher: async () => Response.json({ wrong: true }),
  });
  await assert.rejects(
    invalid.get("/api/v1/maps/", z.object({ areas: z.array(z.string()) })),
  );
  const hung = createApiClient({
    baseUrl: "https://api.example.com",
    timeoutMs: 15,
    fetcher: async (_, init) =>
      new Promise((_, reject) => {
        if (init?.signal?.aborted) return reject(new Error("aborted"));
        init?.signal?.addEventListener(
          "abort",
          () => reject(new Error("aborted")),
          { once: true },
        );
      }),
  });
  await assert.rejects(hung.get("/api/v1/maps/", z.unknown()), /aborted/);
  const abort = new AbortController();
  abort.abort();
  await assert.rejects(
    hung.get("/api/v1/maps/", z.unknown(), { signal: abort.signal }),
    /aborted/,
  );
});
test("only HTTPS origins and explicit local development origins are accepted", () => {
  assert.equal(
    validateApiOrigin("http://10.0.2.2:3000"),
    "http://10.0.2.2:3000",
  );
  for (const origin of [
    "http://evil.example",
    "https://user:pass@example.com",
    "https://example.com/path",
    "https://example.com?token=x",
  ])
    assert.throws(() => validateApiOrigin(origin));
});
function memoryStore() {
  const data = new Map<string, string>();
  let fail = false;
  return {
    data,
    failNext: () => {
      fail = true;
    },
    getItemAsync: async (k: string) => data.get(k) ?? null,
    setItemAsync: async (k: string, v: string) => {
      if (fail) {
        fail = false;
        throw new Error("device storage unavailable");
      }
      assert.ok(Buffer.byteLength(v) <= 2000);
      data.set(k, v);
    },
    deleteItemAsync: async (k: string) => {
      data.delete(k);
    },
  };
}
test("large Unicode sessions survive secure chunking, rotation, and removal", async () => {
  const store = memoryStore();
  let id = 0;
  const secure = createSecureStorage(store, () => `generation-${++id}`);
  const value = JSON.stringify({
    access_token: "x".repeat(8000),
    metadata: "🪸é".repeat(1800),
  });
  await secure.setItem("sb-project-auth-token", value);
  assert.equal(await secure.getItem("sb-project-auth-token"), value);
  await secure.setItem("sb-project-auth-token", "new-session");
  assert.equal(await secure.getItem("sb-project-auth-token"), "new-session");
  assert.equal(
    [...store.data.keys()].some((k) => k.includes("generation-1")),
    false,
  );
  await secure.removeItem("sb-project-auth-token");
  assert.equal(store.data.size, 0);
});
test("failed and concurrent secure writes cannot replace the previous confirmed session with partial data", async () => {
  const store = memoryStore();
  let id = 0;
  const secure = createSecureStorage(store, () => `generation-${++id}`);
  await secure.setItem("session", "previous");
  store.failNext();
  await assert.rejects(secure.setItem("session", "next".repeat(1000)));
  assert.equal(await secure.getItem("session"), "previous");
  await Promise.all([
    secure.setItem("session", "first"),
    secure.setItem("session", "second"),
  ]);
  assert.equal(await secure.getItem("session"), "second");
  await assert.rejects(secure.getItem("bad:key"));
});
test("welcome is independent of account state; malformed state fails open", () => {
  assert.deepEqual(parseWelcome("{bad"), emptyWelcome);
  assert.equal(
    parseWelcome(JSON.stringify({ version: 1, state: "skipped", slide: 2 }))
      .state,
    "skipped",
  );
  assert.equal(resolveStartup(emptyWelcome, classifyLink("/"), false), "/");
  assert.equal(
    resolveStartup(emptyWelcome, classifyLink("/"), true),
    "/welcome",
  );
  assert.equal(
    resolveStartup(
      { version: 1, state: "completed", slide: 2 },
      classifyLink("/"),
      true,
    ),
    "/",
  );
});
test("allowed app links outrank welcome; no token/foreign destination is forwarded into preview state", () => {
  assert.equal(
    resolveStartup(
      emptyWelcome,
      classifyLink("unlockparadise://auth/callback?code=sensitive"),
      true,
    ),
    "/link-preview?kind=auth",
  );
  assert.equal(
    classifyLink("https://unlockparadise.ph/place/opaque-id/").kind,
    "destination",
  );
  assert.equal(classifyLink("https://evil.example/profile/").route, "/");
  assert.equal(
    classifyLink("https://unlockparadise.ph@evil.example/profile/").route,
    "/",
  );
  assert.equal(classifyLink("unlockparadise://profile").route, "/profile");
  assert.equal(classifyLink("//evil.example/profile").route, "/");
});
