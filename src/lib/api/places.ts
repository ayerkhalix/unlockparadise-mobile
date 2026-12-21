import { z } from "zod";
import { ApiError, type createApiClient } from "./client";

const coordinate = z.number().finite();
const media = z.object({
  kind: z.string(),
  position: z.number().default(0),
  focal_x: z.number().min(0).max(100).nullish(),
  focal_y: z.number().min(0).max(100).nullish(),
  media: z
    .object({ id: z.uuid(), status: z.string(), alt: z.string().nullish() })
    .nullable(),
});
const summarySchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  vip_content: z.boolean(),
  travel_minutes: z.number().nonnegative().nullable().default(null),
  published_at: z.string().nullish().catch(null),
  rating_count: z.number().nonnegative().nullish().catch(null),
  rating_average: z.number().min(0).max(5).nullish().catch(null),
  accessibility: z.array(z.string()).default([]),
  assets: z.array(z.string()).default([]),
  place_areas: z
    .array(
      z.object({ areas: z.object({ name: z.string(), slug: z.string() }) }),
    )
    .default([]),
  place_categories: z
    .array(
      z.object({
        categories: z.object({ name: z.string(), slug: z.string() }),
      }),
    )
    .default([]),
  place_media: z.array(media).default([]),
  preview_id: z.uuid().optional(),
  preview_version: z.string().optional(),
});

export type PlaceSummary = z.infer<typeof summarySchema>;

function restrictPremiumSummary(place: PlaceSummary): PlaceSummary {
  return {
    ...place,
    slug: place.id,
    title: "Explorer+ destination",
    travel_minutes: null,
    published_at: null,
    rating_count: null,
    rating_average: null,
    accessibility: [],
    assets: [],
    place_media: [],
  };
}

function toPublicPlace(place: PlaceSummary): PlaceSummary {
  return place.vip_content ? restrictPremiumSummary(place) : place;
}

export const publicPlaceSchema = summarySchema.transform(toPublicPlace);
export const placesSchema = z.object({ data: z.array(publicPlaceSchema) });

const publicPlacePreviewSchema = z.object({
  // A locked response omits vip_content. Only explicit public records are free.
  data: summarySchema
    .extend({ vip_content: z.boolean().default(true) })
    .transform(toPublicPlace),
});

export async function readPublicPlaceSummary(
  api: Pick<
    ReturnType<typeof createApiClient>,
    "get" | "getPublicPlacePreview"
  >,
  identifier: string,
  signal?: AbortSignal,
): Promise<PlaceSummary> {
  const { data: preview } = await api.getPublicPlacePreview(
    identifier,
    publicPlacePreviewSchema,
    signal,
  );
  if (
    z.uuid().safeParse(identifier).success &&
    preview.id.toLowerCase() !== identifier.toLowerCase()
  )
    throw new ApiError(404, "Destination not found.");
  if (preview.vip_content) return preview;

  // The anonymous detail route provides the title and ID. Browse owns the photo
  // and discovery metadata, so match the exact ID even when titles are shared.
  const limit = 100;
  for (let offset = 0; offset <= 10000; offset += limit) {
    const { data } = await api.get(
      placesPath("", "", preview.title, offset, undefined, limit),
      placesSchema,
      { signal },
    );
    const match = data.find(({ id }) => id === preview.id);
    if (match) return match;
    if (data.length < limit) break;
  }
  return preview;
}

// A premium listing with no linked cover cannot serve an opaque preview.
const memberPlaceSummarySchema = summarySchema.transform((place) =>
  place.vip_content
    ? {
        ...place,
        slug: place.id,
        preview_id:
          place.preview_id === place.id ||
          place.place_media.some(
            ({ kind, media }) => kind === "cover" && media?.status === "ready",
          )
            ? place.id
            : undefined,
      }
    : place,
);
export const memberPlacesSchema = z.object({
  data: z.array(memberPlaceSummarySchema),
});
export const accountPlaceDetailSchema = z.object({
  data: summarySchema.extend({
    place_details: z
      .object({
        description: z.string().nullish(),
        content: z.string().nullish(),
        excerpt: z.string().nullish().catch(null),
        weekday_crowd: z.string().nullish(),
        weekend_crowd: z.string().nullish(),
        guide_facts: z
          .record(z.string(), z.string())
          .optional()
          .catch(undefined),
        hike_minutes: z.number().nonnegative().nullish().catch(null),
        boat_minutes: z.number().nonnegative().nullish().catch(null),
        departure_port: z.string().nullish().catch(null),
        journey_start: z.string().nullish().catch(null),
        road_minutes: z.number().nonnegative().nullish().catch(null),
        boat_required: z.boolean().nullish().catch(null),
        transport_minutes: z
          .record(z.string(), z.number().nonnegative().nullable())
          .optional()
          .catch(undefined),
        travel_notes: z.string().nullish().catch(null),
        travel_legs: z
          .array(
            z
              .object({
                mode: z.string().trim().min(1),
                from: z.string().trim().min(1),
                to: z.string().trim().min(1),
                minutes: z.number().finite().nonnegative().nullish(),
                max_minutes: z.number().finite().nonnegative().nullish(),
                wait_minutes: z.number().finite().nonnegative().nullish(),
              })
              .refine(
                ({ minutes, max_minutes }) =>
                  max_minutes == null ||
                  (minutes != null && max_minutes >= minutes),
              ),
          )
          .max(20)
          .optional()
          .catch(undefined),
        latitude: coordinate.min(-90).max(90).nullable(),
        longitude: coordinate.min(-180).max(180).nullable(),
        starting_point: z.string().nullish(),
        access_points: z
          .array(
            z.object({
              name: z.string(),
              type: z.string(),
              directions: z.string(),
              latitude: coordinate.min(-90).max(90),
              longitude: coordinate.min(-180).max(180),
            }),
          )
          .default([]),
      })
      .nullable(),
    display: z
      .object({
        visible: z.record(z.string(), z.boolean()),
        gallery: z.string(),
        location: z.string(),
      })
      .optional(),
    nearby: z
      .array(
        z.object({
          id: z.uuid(),
          name: z.string(),
          kind: z.enum(["food", "coffee", "stay", "activity", "tour", "other"]),
          stay_type: z
            .enum([
              "hotel",
              "resort",
              "guesthouse",
              "hostel",
              "campsite",
              "other",
            ])
            .optional(),
          note: z.string(),
          maps_url: z.url(),
          contact_phone: z
            .string()
            .regex(/^\+?[0-9 ()-]{7,30}$/)
            .optional(),
          booking_url: z.url({ protocol: /^https$/ }).optional(),
        }),
      )
      .default([]),
    recommendations: z
      .array(
        z.object({
          id: z.uuid(),
          slug: z.string(),
          title: z.string(),
          area: z.string(),
          category: z.string(),
          image: z.string().nullable(),
          vip: z.boolean(),
        }),
      )
      .default([]),
  }),
});

export const placeDetailSchema = accountPlaceDetailSchema.transform(
  ({ data }) => {
    if (data.vip_content)
      throw new Error("Premium details are not part of the public reader.");
    return { data };
  },
);
export type PlaceDetail = z.infer<typeof placeDetailSchema>["data"];
export const PAGE_SIZE = 24;
export type BrowseOrigin = readonly [longitude: number, latitude: number];
export function placesPath(
  area: string,
  category: string,
  search: string,
  offset = 0,
  origin?: BrowseOrigin,
  limit = PAGE_SIZE,
) {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  if (area) params.set("area", area);
  if (category) params.set("category", category);
  if (search.trim()) params.set("search", search.trim().slice(0, 200));
  if (origin) {
    params.set("sort", "distance");
    params.set("lng", origin[0].toFixed(3));
    params.set("lat", origin[1].toFixed(3));
  }
  return `/api/v1/places/?${params}`;
}
export function compareTravelTime(a?: number | null, b?: number | null) {
  if (a == null) return b == null ? 0 : 1;
  return b == null ? -1 : a - b;
}

export async function readPlacesByTravelTime(
  fetchPage: (
    offset: number,
    limit: number,
  ) => Promise<{ data: PlaceSummary[] }>,
  expected?: number,
) {
  const limit = 100;
  const places = new Map<string, PlaceSummary>();
  let previousPageEmpty = false;
  // The API can omit filtered rows from a page. Use the metadata count when available.
  for (let offset = 0; offset <= 10000; offset += limit) {
    const { data } = await fetchPage(offset, limit);
    for (const place of data) places.set(place.id, place);
    const hasKnownRemainder = expected !== undefined && places.size < expected;
    if (!data.length && (!hasKnownRemainder || previousPageEmpty)) break;
    if (data.length < limit && expected !== undefined && !hasKnownRemainder)
      break;
    previousPageEmpty = !data.length;
  }
  return [...places.values()].sort((a, b) =>
    compareTravelTime(a.travel_minutes, b.travel_minutes),
  );
}

export function filterDiscoveryPlaces(places: PlaceSummary[], search: string) {
  const normalize = (value: string) =>
    value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
  const term = normalize(search.trim());
  if (!term) return places;
  const words = term.split(/\s+/);
  return places
    .flatMap((place) => {
      const title = normalize(place.title);
      const tokens = title.split(/[^\p{L}\p{N}]+/u);
      if (title.startsWith(term)) return [{ place, rank: 0 }];
      if (words.every((word) => tokens.some((token) => token.startsWith(word))))
        return [{ place, rank: 1 }];
      return term.length > 1 && title.includes(term)
        ? [{ place, rank: 2 }]
        : [];
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ place }) => place);
}

export function publicPhotos(
  place: Pick<
    PlaceSummary,
    "id" | "vip_content" | "preview_id" | "preview_version" | "place_media"
  >,
) {
  if (place.vip_content)
    return place.preview_id === place.id
      ? [
          {
            source: `/api/previews/${place.id}/?v=${encodeURIComponent(place.preview_version || "")}`,
            x: 50,
            y: 50,
          },
        ]
      : [];
  return mediaPhotos(place);
}

export function mediaPhotos(place: Pick<PlaceSummary, "place_media">) {
  const seen = new Set<string>();
  return [...place.place_media]
    .sort(
      (a, b) =>
        Number(b.kind === "cover") - Number(a.kind === "cover") ||
        a.position - b.position,
    )
    .flatMap((photo) => {
      if (
        !photo.media ||
        !["cover", "gallery"].includes(photo.kind) ||
        !["ready", "legacy"].includes(photo.media.status) ||
        seen.has(photo.media.id)
      )
        return [];
      seen.add(photo.media.id);
      return [
        {
          source: `/api/media/${photo.media.id}/`,
          ...(photo.media.alt ? { alt: photo.media.alt } : {}),
          x: photo.focal_x ?? 50,
          y: photo.focal_y ?? 50,
        },
      ];
    });
}
