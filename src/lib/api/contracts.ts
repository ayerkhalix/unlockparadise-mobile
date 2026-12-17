import { z } from "zod";

export const mapMetadataSchema = z.object({
  areas: z.array(
    z.object({
      name: z.string(),
      slug: z.string(),
      coords: z.tuple([
        z.number().finite().min(-180).max(180),
        z.number().finite().min(-90).max(90),
      ]),
      desc: z.string().nullable().optional(),
      zoom: z.number().min(7).max(17).optional(),
    }),
  ),
  categories: z.array(
    z.object({
      name: z.string(),
      slug: z.string(),
      image: z.string(),
      displayOrder: z.number().int().optional(),
      imageAspectRatio: z.number().optional(),
    }),
  ),
  availability: z.record(
    z.string(),
    z.record(z.string(), z.number().int().nonnegative()),
  ),
  areaCategoryDisplay: z
    .record(
      z.string(),
      z.record(
        z.string(),
        z.object({
          visible: z.boolean(),
          image: z.string().optional(),
          imageAspectRatio: z.number().positive().optional(),
        }),
      ),
    )
    .optional(),
  categoryCounts: z
    .record(z.string(), z.number().int().nonnegative())
    .optional(),
  capabilities: z
    .object({ nearby_discovery: z.boolean().optional() })
    .optional(),
});
export type MapMetadata = z.infer<typeof mapMetadataSchema>;

export function publishedCategoriesForArea(data?: MapMetadata, area?: string) {
  const categories = categoriesForArea(data, area);
  if (!area) return categories;
  const counts = data?.availability[area];
  return categories.filter(({ slug }) => (counts?.[slug] ?? 0) > 0);
}

export function categoriesForArea(data?: MapMetadata, area?: string) {
  const display = data?.areaCategoryDisplay;
  const rules = area ? display?.[area] : undefined;
  const areaCovers = Object.values(display ?? {});
  return (data?.categories ?? []).flatMap((category) => {
    const rule = rules?.[category.slug];
    if (rule?.visible === false) return [];
    const cover = rule?.image
      ? rule
      : category.image
        ? undefined
        : areaCovers
            .map((entry) => entry[category.slug])
            .find((entry) => entry?.visible && entry.image);
    if (!cover?.image) return [category];
    return [
      {
        ...category,
        image: cover.image,
        imageAspectRatio: cover.imageAspectRatio,
      },
    ];
  });
}
