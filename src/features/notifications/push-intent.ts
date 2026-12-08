import { z } from "zod";

const common = {
  owner: z.uuid(),
  delivery_id: z.uuid(),
  expires_at: z.iso.datetime({ offset: true }),
};
const slug = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const notificationIntent = z.discriminatedUnion("type", [
  z.object({
    ...common,
    type: z.literal("trip"),
    trip_id: z.uuid(),
    day_id: z.uuid().optional(),
    stop_id: z.uuid().optional(),
  }),
  z.object({
    ...common,
    type: z.literal("browse"),
    area: slug.optional(),
    category: slug.optional(),
  }),
  z.object({ ...common, type: z.literal("bucketlist"), area: slug.optional() }),
]);

export function readPushIntent(data: unknown, now = Date.now()) {
  const result = notificationIntent.safeParse(data);
  if (!result.success || Date.parse(result.data.expires_at) + 86_400_000 < now)
    return null;
  return result.data;
}
