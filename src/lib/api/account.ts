import { z } from "zod";

export const accountSchema = z.object({
  data: z.object({
    id: z.uuid(),
    display_name: z.string(),
    legacy_id: z.number().int().nullable().optional(),
    avatar_preset: z.string().nullable().optional(),
    featured_place_id: z.uuid().nullable().optional(),
    terms_accepted_at: z.string().nullable(),
  }),
  access: z.object({ premium: z.boolean() }),
});

export const membershipsSchema = z.object({
  data: z.array(
    z.object({
      status: z.string(),
      kind: z.string(),
      paid_through: z.string().nullable(),
      membership_plans: z.object({ label: z.string() }).nullable(),
    }),
  ),
  premium: z.boolean(),
});
