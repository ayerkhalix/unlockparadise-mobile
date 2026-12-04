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
  categoryCounts: z
    .record(z.string(), z.number().int().nonnegative())
    .optional(),
  capabilities: z
    .object({ nearby_discovery: z.boolean().optional() })
    .optional(),
});
export type MapMetadata = z.infer<typeof mapMetadataSchema>;
