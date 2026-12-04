import { z } from "zod";
import type { createApiClient } from "./client";

export type Collection = "bucketlist" | "portfolio";
export type CollectionOperation = "save" | "unsave" | "visit" | "unvisit";
const placeId = z.uuid();

const entry = z.object({
  place_id: placeId,
  saved_at: z.string().nullable(),
  visited_at: z.string().nullable(),
  place: z
    .object({
      id: placeId,
      title: z.string(),
      area: z.string(),
      category: z.string(),
      image: z.string().nullable(),
      vip: z.boolean(),
    })
    .nullable(),
});
export type CollectionEntry = z.infer<typeof entry>;

const collection = z.object({ data: z.array(entry) });
export type CollectionResponse = z.infer<typeof collection>;
const result = z.object({
  data: z.object({ saved: z.boolean(), visited: z.boolean() }),
});
type Api = ReturnType<typeof createApiClient>;

export function getCollection(
  api: Api,
  owner: string,
  kind: Collection,
  signal?: AbortSignal,
) {
  return api.get(`/api/v1/${kind}/`, collection, {
    auth: "required",
    owner,
    signal,
  });
}

export function setCollectionPlace(
  api: Api,
  owner: string,
  id: string,
  op: CollectionOperation,
  signal?: AbortSignal,
) {
  const kind = op === "save" || op === "unsave" ? "bucketlist" : "portfolio";
  return api.write(
    "POST",
    `/api/v1/${kind}/`,
    result,
    { place_id: placeId.parse(id), op },
    owner,
    signal,
  );
}

export function undoRemoval(
  kind: Collection,
  item: CollectionEntry,
): CollectionOperation[] {
  if (kind === "bucketlist") return ["save"];
  // The existing visit operation clears saved_at. Keep both flags for older rows
  // that deliberately carry both, including when saved again after a visit.
  return item.saved_at ? ["visit", "save"] : ["visit"];
}

export function applyBucketlistRemovals(
  rows: CollectionEntry[],
  kind: Collection,
  removed: ReadonlySet<string>,
) {
  return kind === "bucketlist"
    ? rows.filter((row) => !removed.has(row.place_id))
    : rows.map((row) =>
        row.saved_at && removed.has(row.place_id)
          ? { ...row, saved_at: null }
          : row,
      );
}
