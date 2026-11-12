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

// S1 is an anonymous reader. Never retain premium payloads even if a server
// accidentally broadens its guest projection. Authenticated content belongs to S2.
export const publicPlaceSchema = summarySchema.transform((place) =>
  place.vip_content
    ? {
        ...place,
        slug: place.id,
        title: "Explorer+ destination",
        travel_minutes: null,
        accessibility: [],
        assets: [],
        place_media: [],
      }
    : place,
);
export const placesSchema = z.object({ data: z.array(publicPlaceSchema) });
export type PublicPlace = z.infer<typeof publicPlaceSchema>;
export const accountPlaceDetailSchema = z.object({
  data: summarySchema.extend({
    place_details: z
      .object({
        description: z.string().nullish(),
        content: z.string().nullish(),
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
    PublicPlace,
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

export function mediaPhotos(place: Pick<PublicPlace, "place_media">) {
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
