import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createApiClient } from "../src/lib/api/client";
import { config } from "../src/lib/api/config";
import { mapMetadataSchema } from "../src/lib/api/contracts";
import { placesSchema, publicPhotos } from "../src/lib/api/places";
import { publicImageUrl } from "../src/lib/media/public-image";
async function main() {
  const client = createApiClient({ baseUrl: config.apiBaseUrl });
  const catalog = await client.get("/api/v1/maps/", mapMetadataSchema);
  assert(catalog.areas.length > 0);
  const result = await client.get(
    "/api/v1/places/?area=puerto-princesa&category=beaches&limit=100",
    placesSchema,
  );
  const ordinary = result.data.find((place) => !place.vip_content);
  const premium = result.data.find((place) => place.vip_content);
  assert(ordinary && premium, "Need public and restricted discovery records.");
  const detail = await fetch(
    `${config.apiBaseUrl}/api/v1/places/${ordinary.id}/`,
  );
  const locked = await fetch(
    `${config.apiBaseUrl}/api/v1/places/${premium.id}/`,
  );
  assert.equal(
    detail.status,
    403,
    "Guest guides remain sign-in gated under current policy.",
  );
  assert.equal(locked.status, 403);
  const gate = await locked.json();
  assert.equal(gate.access, "restricted");
  assert(!JSON.stringify(gate).includes("latitude"));
  const search = await client.get(
    `/api/v1/places/?search=${encodeURIComponent(ordinary.title)}&limit=24`,
    placesSchema,
  );
  assert(search.data.some((place) => place.id === ordinary.id));
  const imageChecks = [];
  for (const place of [ordinary, premium]) {
    const source = publicPhotos(place)[0];
    assert(source);
    const url = publicImageUrl(source.source, config.apiBaseUrl, 360, 3)!;
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    assert.equal(response.status, 200);
    assert(response.headers.get("content-type")?.startsWith("image/"));
    assert(!response.url.includes("/render/image/"));
    imageChecks.push({
      kind: place.vip_content ? "opaque-preview" : "public-cover",
      requestedWidth: 1080,
      bytes: (await response.arrayBuffer()).byteLength,
      contentType: response.headers.get("content-type"),
      runtimeTransform: false,
    });
  }
  const evidence = {
    verifiedAt: new Date().toISOString(),
    areas: catalog.areas.length,
    categories: catalog.categories.length,
    places: result.data.length,
    publicCards: result.data.filter((place) => !place.vip_content).length,
    ordinaryGuide: detail.status,
    premiumGuide: locked.status,
    search: "passed",
    imageChecks,
    mutations: 0,
  };
  await mkdir("artifacts", { recursive: true });
  await writeFile(
    "artifacts/s1-discovery-readonly.json",
    JSON.stringify(evidence, null, 2),
  );
  console.log(JSON.stringify(evidence, null, 2));
}
void main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "Discovery check failed",
  );
  process.exitCode = 1;
});
