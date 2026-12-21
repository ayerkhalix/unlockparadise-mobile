import {
  type QueryClient,
  queryOptions,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { Platform } from "react-native";
import { useCallback } from "react";
import { api, useAccount } from "@/lib/query/provider";
import {
  mapCatalogQueryKey,
  writeMapCatalogCache,
} from "@/lib/query/map-catalog-cache";
import { ApiError } from "@/lib/api/client";
import { mapMetadataSchema } from "@/lib/api/contracts";
import {
  applyDiscoveryFilters,
  type DiscoveryFilters,
} from "@/lib/api/discovery-filters";
import {
  PAGE_SIZE,
  readPlacesByTravelTime,
  filterDiscoveryPlaces,
  memberPlacesSchema,
  placesPath,
  placesSchema,
  placeDetailSchema,
  accountPlaceDetailSchema,
  publicPlaceSchema,
  readPublicPlaceSummary,
  type PlaceDetail,
  type PlaceSummary,
  type BrowseOrigin,
} from "@/lib/api/places";
import {
  guideCategory,
  type GuideCategory,
} from "@/lib/media/destination-guide";

const publicPlaceKey = (id: string) => ["public", "place-summary", id] as const;
const memberPlaceKey = (id: string, owner?: string) =>
  ["account", owner, "premium-discovery", "summary", id] as const;

export function rememberPlaceSummary(
  client: QueryClient,
  place: PlaceSummary,
  owner?: string,
) {
  // Signed-in listings can include member gallery IDs even for free places.
  if (owner) client.setQueryData(memberPlaceKey(place.id, owner), place);
  else
    client.setQueryData(
      publicPlaceKey(place.id),
      publicPlaceSchema.parse(place),
    );
}

export function mapCatalogRetryInterval(error: unknown) {
  if (!error) return false;
  if (!(error instanceof ApiError)) return 15000;
  if (error.status === 429) return 30000;
  return error.status === 408 || error.status >= 500 ? 15000 : false;
}

export function mapCatalogOptions() {
  return queryOptions({
    queryKey: mapCatalogQueryKey,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    queryFn: async ({ signal }) => {
      const catalog = await api.get("/api/v1/maps/", mapMetadataSchema, {
        signal,
      });
      if (Platform.OS !== "web")
        void writeMapCatalogCache(catalog).catch(() => {});
      return catalog;
    },
  });
}

export function useMapCatalog(enabled = true, recover = false) {
  return useQuery({
    ...mapCatalogOptions(),
    enabled,
    refetchInterval: ({ state }) =>
      recover && !state.data ? mapCatalogRetryInterval(state.error) : false,
  });
}
export function usePlaces(
  area: string,
  category: string,
  search: string,
  expected?: number,
  owner?: string,
  enabled = true,
  origin?: BrowseOrigin,
) {
  const filterKey = [area, category, search, ...(origin ? [origin] : [])];
  return useInfiniteQuery({
    queryKey: owner
      ? ["account", owner, "premium-discovery", "places", ...filterKey]
      : ["public", "places", ...filterKey],
    enabled,
    initialPageParam: 0,
    queryFn: ({ signal, pageParam }) =>
      api.get(
        placesPath(area, category, search, pageParam, origin),
        owner ? memberPlacesSchema : placesSchema,
        { signal, ...(owner ? { auth: "required", owner } : {}) },
      ),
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
export function travelTimePlacesOptions(
  area: string,
  category: string,
  expected?: number,
  owner?: string,
) {
  const filterKey = [area, category, expected];
  return queryOptions({
    queryKey: owner
      ? [
          "account",
          owner,
          "premium-discovery",
          "places-by-travel-time",
          ...filterKey,
        ]
      : ["public", "places-by-travel-time", ...filterKey],
    queryFn: ({ signal }) =>
      readPlacesByTravelTime(
        (offset, limit) =>
          api.get(
            placesPath(area, category, "", offset, undefined, limit),
            owner ? memberPlacesSchema : placesSchema,
            { signal, ...(owner ? { auth: "required", owner } : {}) },
          ),
        expected,
      ),
  });
}

export function useTravelTimePlaces(
  area: string,
  category: string,
  search: string,
  expected?: number,
  owner?: string,
  enabled = true,
  filters?: DiscoveryFilters,
) {
  return useQuery({
    ...travelTimePlacesOptions(area, category, expected, owner),
    enabled,
    select: useCallback(
      (places: PlaceSummary[]) =>
        filterDiscoveryPlaces(
          filters ? applyDiscoveryFilters(places, filters) : places,
          search,
        ),
      [filters, search],
    ),
  });
}

export function usePlaceSummary(id: string, fetchIfMissing = true) {
  const { premium, verifiedOwner } = useAccount();
  const owner = premium ? verifiedOwner : undefined;
  const memberSummary = useQuery<PlaceSummary | null>({
    queryKey: memberPlaceKey(id, owner),
    queryFn: async () => null,
    enabled: false,
    staleTime: Infinity,
  });
  const member = owner ? memberSummary.data : undefined;
  const publicSummary = useQuery({
    queryKey: publicPlaceKey(id),
    queryFn: ({ signal }) => readPublicPlaceSummary(api, id, signal),
    enabled: Boolean(id) && fetchIfMissing && !member,
    staleTime: Infinity,
  });
  return {
    data: member || publicSummary.data,
    memberMedia: Boolean(member),
    error: publicSummary.error,
    isError: publicSummary.isError,
    isFetching: publicSummary.isFetching,
    isPaused: publicSummary.isPaused,
    refetch: publicSummary.refetch,
  };
}

export function useGuideCatalogEntry(
  guide: PlaceDetail | undefined,
  needed: boolean,
) {
  const { verifiedOwner: owner, premium } = useAccount();
  return useQuery<PlaceSummary | null>({
    queryKey: [
      "account",
      owner,
      premium ? "premium-place" : "place",
      guide?.id,
      "catalog-entry",
    ],
    enabled: Boolean(
      guide && owner && needed && (!guide.vip_content || premium),
    ),
    queryFn: async ({ signal }) => {
      if (!guide || !owner) return null;
      // The detail route can omit taxonomy on an ID-only deep link.
      const result = await api.get(
        placesPath("", "", guide.title),
        placesSchema,
        {
          auth: "required",
          owner,
          signal,
        },
      );
      return result.data.find(({ id }) => id === guide.id) ?? null;
    },
  });
}

export function useGuideCategory(
  guide?: PlaceDetail,
  summary?: PlaceSummary | null,
): GuideCategory | undefined {
  const known =
    guideCategory(guide?.place_categories) ??
    guideCategory(summary?.place_categories);
  const lookup = useGuideCatalogEntry(guide, !known);
  return known ?? guideCategory(lookup.data?.place_categories);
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
