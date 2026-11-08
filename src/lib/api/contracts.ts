import { z } from "zod";

export const mapMetadataSchema = z.object({
  areas: z.array(
    z.object({
      name: z.string(),
      slug: z.string(),
      coords: z.tuple([z.number(), z.number()]),
      desc: z.string().nullable().optional(),
    }),
  ),
  categories: z.array(
    z.object({
      name: z.string(),
      slug: z.string(),
      image: z.string(),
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
});
export type MapMetadata = z.infer<typeof mapMetadataSchema>;
