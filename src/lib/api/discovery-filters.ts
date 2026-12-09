import { compareTravelTime, type PlaceSummary } from "./places";
import {
  destinationFeatureKey,
  featuresForCategories,
} from "./destination-features";

export const travelTimeLimit = 80;
export const travelTimeStep = 10;

export type DiscoverySort = "travel" | "name" | "date" | "rating";

export type DiscoveryFilters = {
  access: readonly string[];
  assets: readonly string[];
  minimum: number;
  maximum: number;
  sort: DiscoverySort;
  descending: boolean;
  explorerPlus: boolean;
};

export const defaultDiscoveryFilters: DiscoveryFilters = {
  access: [],
  assets: [],
  minimum: 0,
  maximum: travelTimeLimit,
  sort: "travel",
  descending: false,
  explorerPlus: false,
};

export function discoveryFiltersForCategory(
  filters: DiscoveryFilters,
  category: string,
) {
  const available = featuresForCategories(category ? [category] : []);
  const assets = filters.assets.filter((value) =>
    available.some(
      ({ value: feature }) =>
        destinationFeatureKey(feature) === destinationFeatureKey(value),
    ),
  );
  return assets.length === filters.assets.length
    ? filters
    : { ...filters, assets };
}

function hasTimeRange({ minimum, maximum }: DiscoveryFilters) {
  return minimum > 0 || maximum < travelTimeLimit;
}

export function discoveryFilterCount(filters: DiscoveryFilters) {
  return (
    filters.access.length +
    filters.assets.length +
    Number(hasTimeRange(filters)) +
    Number(filters.explorerPlus) +
    Number(filters.sort !== "travel" || filters.descending)
  );
}

function matchesFacet(values: string[], selected: readonly string[]) {
  return (
    !selected.length ||
    values.some((value) =>
      selected.includes(
        value
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-"),
      ),
    )
  );
}

export function applyDiscoveryFilters(
  places: PlaceSummary[],
  filters: DiscoveryFilters,
) {
  const { minimum, maximum, sort, explorerPlus, access, assets } = filters;
  const selectedAssets = new Set(assets.map(destinationFeatureKey));
  const rangeActive = hasTimeRange(filters);
  const direction = filters.descending ? -1 : 1;
  return places
    .filter((place) => {
      if (explorerPlus && !place.vip_content) return false;
      const time = place.travel_minutes;
      if (
        rangeActive &&
        (time == null ||
          time < minimum ||
          (maximum < travelTimeLimit && time > maximum))
      )
        return false;
      return (
        matchesFacet(place.accessibility, access) &&
        (!selectedAssets.size ||
          place.assets.some((asset) =>
            selectedAssets.has(destinationFeatureKey(asset)),
          ))
      );
    })
    .sort((a, b) => {
      const byTitle = a.title.localeCompare(b.title);
      if (sort === "name") return direction * byTitle;
      if (sort === "date") {
        const date = (place: PlaceSummary) =>
          Date.parse(place.published_at ?? "") || 0;
        return direction * (date(a) - date(b)) || byTitle;
      }
      if (sort === "rating") {
        const aCount = a.rating_count ?? 0;
        const bCount = b.rating_count ?? 0;
        if (!aCount || !bCount)
          return Number(!aCount) - Number(!bCount) || byTitle;
        return (
          direction * ((a.rating_average ?? 0) - (b.rating_average ?? 0)) ||
          bCount - aCount ||
          byTitle
        );
      }
      // Keep destinations with no published travel time at the end in both orders.
      if (a.travel_minutes == null || b.travel_minutes == null)
        return compareTravelTime(a.travel_minutes, b.travel_minutes) || byTitle;
      return direction * (a.travel_minutes - b.travel_minutes) || byTitle;
    });
}
