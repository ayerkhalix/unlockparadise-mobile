import { z } from "zod";
import { config } from "@/lib/api/config";
import { mapMetadataSchema, type MapMetadata } from "@/lib/api/contracts";
import storage from "@/lib/startup/settings-storage";

export const mapCatalogQueryKey = ["public", "map-metadata"] as const;
const storageKey = "upd.public-map.v1";
const maxAgeMs = 24 * 60 * 60 * 1000;
const record = z.object({
  origin: z.string(),
  updatedAt: z.number().int().positive(),
  catalog: mapMetadataSchema,
});
export type CachedMapCatalog = z.infer<typeof record>;

export async function readMapCatalogCache() {
  try {
    const raw = await storage.getItem(storageKey);
    if (!raw) return;
    const cached = record.safeParse(JSON.parse(raw));
    if (!cached.success || cached.data.origin !== config.apiBaseUrl) return;
    const age = Date.now() - cached.data.updatedAt;
    if (age >= 0 && age < maxAgeMs) return cached.data;
  } catch {
    // First launch can continue when the local cache is missing or corrupted.
  }
}

export async function writeMapCatalogCache(catalog: MapMetadata) {
  const value: CachedMapCatalog = {
    origin: config.apiBaseUrl,
    updatedAt: Date.now(),
    catalog,
  };
  await storage.setItem(storageKey, JSON.stringify(value));
}
