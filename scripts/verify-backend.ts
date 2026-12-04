import { createApiClient } from "../src/lib/api/client";
import { config } from "../src/lib/api/config";
import { mapMetadataSchema } from "../src/lib/api/contracts";
import { getPublicMembershipPlans } from "../src/lib/api/membership-plans";
import { writeFile, mkdir } from "node:fs/promises";

async function main() {
  const client = createApiClient({ baseUrl: config.apiBaseUrl });
  const [maps, plans, anonymous, invalid, anonymousMembership] =
    await Promise.all([
      client.get("/api/v1/maps/", mapMetadataSchema),
      getPublicMembershipPlans(),
      fetch(`${config.apiBaseUrl}/api/v1/me/`),
      fetch(`${config.apiBaseUrl}/api/v1/me/`, {
        headers: { Authorization: "Bearer invalid-test-token" },
      }),
      fetch(`${config.apiBaseUrl}/api/v1/memberships/`),
    ]);
  if (
    anonymous.status !== 401 ||
    invalid.status !== 401 ||
    anonymousMembership.status !== 401
  )
    throw new Error("Unexpected protected API boundary.");
  const result = {
    verifiedAt: new Date().toISOString(),
    origin: config.apiBaseUrl,
    mapAreas: maps.areas.length,
    categories: maps.categories.length,
    publicMembershipPlans: plans.length,
    anonymousMembership: anonymousMembership.status,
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
