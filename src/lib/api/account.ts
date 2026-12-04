import { z } from "zod";
import type { createApiClient } from "./client";

export const accountSchema = z.object({
  data: z.object({
    id: z.uuid(),
    display_name: z.string(),
    created_at: z.string().nullish(),
    legacy_id: z.number().int().nullable().optional(),
    avatar_preset: z.string().nullable().optional(),
    terms_accepted_at: z.string().nullable(),
  }),
  access: z.object({ premium: z.boolean() }),
});

const updatedProfile = z.object({
  data: z.object({
    display_name: z.string(),
  }),
});

export function updateDisplayName(
  api: ReturnType<typeof createApiClient>,
  owner: string,
  displayName: string,
  signal: AbortSignal,
) {
  return api.patch(
    "/api/v1/me/",
    updatedProfile,
    { display_name: displayName },
    owner,
    signal,
  );
}

export const membershipsSchema = z.object({
  data: z.array(
    z.object({
      status: z.string(),
      kind: z.string(),
      paid_through: z.string().nullable(),
      membership_plans: z
        .object({
          label: z.string(),
          months: z.number().int().positive().nullish(),
        })
        .nullable(),
    }),
  ),
  premium: z.boolean(),
});

export type MembershipHistory = z.infer<typeof membershipsSchema>;
