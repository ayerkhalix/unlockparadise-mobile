import { z } from "zod";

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
    accessibility: [],
    assets: [],
    place_media: [],
  };
}

export const publicPlaceSchema = summarySchema.transform((place) =>
  place.vip_content ? restrictPremiumSummary(place) : place,
);
export const placesSchema = z.object({ data: z.array(publicPlaceSchema) });

// The verified catalog supplies the title. The preview endpoint checks whether
// an opaque cover is available for this place.
const memberPlaceSummarySchema = summarySchema.transform((place) =>
  place.vip_content
    ? {
        ...restrictPremiumSummary(place),
        title: place.title,
        preview_id: place.id,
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
export function placesPath(
  area: string,
  category: string,
  search: string,
  offset = 0,
) {
  const params = new URLSearchParams({
    limit: String(PAGE_SIZE),
    offset: String(offset),
  });
  if (area) params.set("area", area);
  if (category) params.set("category", category);
  if (search.trim()) params.set("search", search.trim().slice(0, 200));
  return `/api/v1/places/?${params}`;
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
          x: photo.focal_x ?? 50,
          y: photo.focal_y ?? 50,
        },
      ];
    });
}
