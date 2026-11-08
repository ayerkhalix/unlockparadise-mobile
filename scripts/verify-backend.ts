import { createApiClient } from "../src/lib/api/client";
import { config } from "../src/lib/api/config";
import { mapMetadataSchema } from "../src/lib/api/contracts";
import { writeFile, mkdir } from "node:fs/promises";

async function main() {
  const client = createApiClient({ baseUrl: config.apiBaseUrl });
  const maps = await client.get("/api/v1/maps/", mapMetadataSchema);
  const anonymous = await fetch(`${config.apiBaseUrl}/api/v1/me/`);
  const invalid = await fetch(`${config.apiBaseUrl}/api/v1/me/`, {
    headers: { Authorization: "Bearer invalid-test-token" },
  });
  if (anonymous.status !== 401 || invalid.status !== 401)
    throw new Error("Unexpected protected API boundary.");
  const result = {
    verifiedAt: new Date().toISOString(),
    origin: config.apiBaseUrl,
    mapAreas: maps.areas.length,
    categories: maps.categories.length,
    anonymousProfile: anonymous.status,
    invalidBearerProfile: invalid.status,
    mutations: 0,
  };
  await mkdir("artifacts", { recursive: true });
  await writeFile(
    "artifacts/backend-readonly.json",
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result, null, 2));
}
void main().catch(() => {
  console.error(
    "Read-only backend verification failed. Check the API configuration and network.",
  );
  process.exitCode = 1;
});
