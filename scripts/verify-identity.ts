import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { accountSchema, membershipsSchema } from "../src/lib/api/account";
import { ApiError, createApiClient } from "../src/lib/api/client";
import { config } from "../src/lib/api/config";
import {
  accountPlaceDetailSchema,
  placesPath,
  placesSchema,
} from "../src/lib/api/places";

async function verify() {
  const { supabaseUrl, publishableKey, apiBaseUrl } = config;
  if (!supabaseUrl || !publishableKey)
    throw new Error("Public Auth configuration is missing.");
  const response = await fetch(new URL("/auth/v1/settings", supabaseUrl), {
    headers: { apikey: publishableKey },
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  assert.ok(response.ok);
  const settings = await response.json();
  assert.equal(settings.external?.email, true);
  assert.equal(settings.mailer_autoconfirm, false);
  const publicApi = createApiClient({ baseUrl: apiBaseUrl });
  for (const path of ["/api/v1/me/", "/api/v1/memberships/"]) {
    await assert.rejects(
      publicApi.get(path, accountSchema),
      (error) => error instanceof ApiError && error.status === 401,
    );
  }
  const result = {
    email: true,
    requiresConfirmation: true,
    google: settings.external?.google === true,
    apple: settings.external?.apple === true,
    anonymousAccountAndMembership: 401,
    fixture: "not supplied",
  };
  const email = process.env.S2_TEST_EMAIL;
  const password = process.env.S2_TEST_PASSWORD;
  if (!email && !password) return result;
  if (!email || !password)
    throw new Error("Both fixture variables are required.");

  const values = new Map<string, string>();
  const makeClient = () =>
    createClient(supabaseUrl, publishableKey, {
      auth: {
        detectSessionInUrl: false,
        autoRefreshToken: false,
        storage: {
          getItem: (key) => values.get(key) ?? null,
          setItem: (key, value) => {
            values.set(key, value);
          },
          removeItem: (key) => {
            values.delete(key);
          },
        },
      },
    });
  let client = makeClient();
  try {
    const login = await client.auth.signInWithPassword({ email, password });
    assert.ok(!login.error && login.data.session);
    const owner = login.data.session.user.id;
    client = makeClient();
    const restored = await client.auth.getSession();
    assert.equal(restored.data.session?.user.id, owner);
    const refresh = await client.auth.refreshSession();
    assert.ok(!refresh.error && refresh.data.session?.user.id === owner);
    const api = createApiClient({
      baseUrl: apiBaseUrl,
      getToken: async (requestedOwner) => {
        const { data } = await client.auth.getSession();
        return data.session?.user.id === requestedOwner
          ? (data.session?.access_token ?? null)
          : null;
      },
    });
    const options = { auth: "required", owner } as const;
    const account = await api.get("/api/v1/me/", accountSchema, options);
    assert.equal(account.data.id, owner);
    const membership = await api.get(
      "/api/v1/memberships/",
      membershipsSchema,
      options,
    );
    assert.equal(account.access.premium, membership.premium);
    const catalog = await publicApi.get(
      placesPath("", "", "Canigaran"),
      placesSchema,
    );
    const beach = catalog.data.find((place) => !place.vip_content);
    assert.ok(beach);
    await api.get(
      `/api/v1/places/${beach.id}/`,
      accountPlaceDetailSchema,
      options,
    );
    const signOut = await client.auth.signOut({ scope: "local" });
    assert.ok(!signOut.error);
    assert.equal((await client.auth.getSession()).data.session, null);
    return {
      ...result,
      fixture:
        "login, restoration, refresh, account, guide and sign-out passed",
      premium: account.access.premium,
    };
  } finally {
    if ((await client.auth.getSession()).data.session)
      await client.auth.signOut({ scope: "local" });
    values.clear();
  }
}

verify()
  .then((result) => console.log(JSON.stringify(result, null, 2)))
  .catch(() => {
    console.error(
      "Identity verification failed. Check staging availability and the controlled fixture configuration.",
    );
    process.exitCode = 1;
  });
