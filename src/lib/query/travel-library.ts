import {
  infiniteQueryOptions,
  queryOptions,
  skipToken,
} from "@tanstack/react-query";
import { getCollection, type Collection } from "@/lib/api/collections";
import { getTripLibrary, itineraryLibraryKey } from "@/lib/api/trips";
import { api } from "./provider";

export const collectionsKey = (owner: string | undefined) =>
  ["account", owner, "collections"] as const;

export function collectionOptions(owner: string | undefined, kind: Collection) {
  return queryOptions({
    queryKey: [...collectionsKey(owner), kind],
    queryFn: owner
      ? ({ signal }) => getCollection(api, owner, kind, signal)
      : skipToken,
  });
}

export function itineraryLibraryOptions(owner: string) {
  return infiniteQueryOptions({
    queryKey: itineraryLibraryKey(owner),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getTripLibrary(api, owner, pageParam, signal),
    getNextPageParam: ({ page, pages }) =>
      page < pages ? page + 1 : undefined,
  });
}
