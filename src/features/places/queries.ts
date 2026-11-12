import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { api, useAccount } from "@/lib/query/provider";
import { mapMetadataSchema } from "@/lib/api/contracts";
import {
  PAGE_SIZE,
  placesPath,
  placesSchema,
  placeDetailSchema,
  accountPlaceDetailSchema,
  type PublicPlace,
} from "@/lib/api/places";

export const publicPlaceKey = (id: string) =>
  ["public", "place-summary", id] as const;
export function useMapCatalog() {
  return useQuery({
    queryKey: ["public", "map-metadata"],
    queryFn: ({ signal }) =>
      api.get("/api/v1/maps/", mapMetadataSchema, { signal }),
  });
}
export function usePlaces(
  area: string,
  category: string,
  search: string,
  expected?: number,
) {
  return useInfiniteQuery({
    queryKey: ["public", "places", area, category, search],
    enabled: Boolean(category || search.trim()),
    initialPageParam: 0,
    queryFn: ({ signal, pageParam }) =>
      api.get(placesPath(area, category, search, pageParam), placesSchema, {
        signal,
      }),
    getNextPageParam: (last, pages, offset) => {
      const loaded = new Set(
        pages.flatMap((page) => page.data.map((place) => place.id)),
      ).size;
      const repeatedEmpty =
        pages.length > 1 &&
        last.data.length === 0 &&
        pages[pages.length - 2].data.length === 0;
      return !repeatedEmpty &&
        offset < 10000 &&
        (last.data.length === PAGE_SIZE ||
          (!search && expected !== undefined && loaded < expected))
        ? offset + PAGE_SIZE
        : undefined;
    },
  });
}
export function usePublicSummary(id: string) {
  return useQuery<PublicPlace | null>({
    queryKey: publicPlaceKey(id),
    // A browse response owns this summary. The API has no by-ID summary endpoint;
    // never refetch an ID as a name search and erase the retained card on resume.
    queryFn: async () => null,
    enabled: false,
    staleTime: Infinity,
  });
}
export function usePlaceDetail(id: string, locked: boolean, disabled = false) {
  const { verifiedOwner: owner, premium } = useAccount();
  return useQuery({
    queryKey: ["account", owner, premium ? "premium-place" : "place", id],
    enabled: Boolean(id && owner) && !disabled && (!locked || premium),
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const detail = await api.get(
        `/api/v1/places/${encodeURIComponent(id)}/`,
        premium ? accountPlaceDetailSchema : placeDetailSchema,
        {
          auth: "required",
          owner,
          signal,
        },
      );
      return detail;
    },
  });
}
