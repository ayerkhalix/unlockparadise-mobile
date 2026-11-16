import { z } from "zod";
import { ApiError, type createApiClient } from "./client";

export const tripIdSchema = z.uuid();
const date = z.iso.date().nullable();
const count = z.number().int().nonnegative();
const positive = z.number().int().positive();
const version = positive;
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const storedTime = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:00(\.0+)?)?$/)
  .transform((value) => value.slice(0, 5))
  .nullish()
  .transform((value) => value ?? null);

const stopSchema = z.object({
  id: tripIdSchema,
  day_id: tripIdSchema,
  position: count,
  notes: z.string(),
  start_time: storedTime,
  end_time: storedTime,
  place: z
    .object({
      title: z.string(),
      area: z.string(),
      category: z.string(),
      image: z.string().nullable(),
    })
    .nullable(),
});

const tripSchema = z
  .object({
    id: tripIdSchema,
    user_id: tripIdSchema,
    title: z.string(),
    version,
    start_date: date,
    end_date: date,
    areas: z.object({ name: z.string() }).nullish(),
    itinerary_days: z
      .array(z.object({ id: tripIdSchema, day_number: positive }))
      .min(1),
    items: z.array(stopSchema),
  })
  .refine((trip) => {
    const days = new Set(trip.itinerary_days.map((day) => day.id));
    return (
      days.size === trip.itinerary_days.length &&
      new Set(trip.items.map((item) => item.id)).size === trip.items.length &&
      trip.items.every((item) => days.has(item.day_id))
    );
  });

const librarySchema = z.object({
  data: z.array(
    z.object({
      id: tripIdSchema,
      title: z.string(),
      area: z.string(),
      start_date: date,
      end_date: date,
      day_count: count,
      stop_count: count,
      image: z.string().nullable(),
    }),
  ),
  page: positive,
  pages: positive,
});

export const stopDraftSchema = z
  .object({
    notes: z.string().max(2000),
    start_time: time.nullable(),
    end_time: time.nullable(),
  })
  .refine(
    ({ start_time: start, end_time: end }) =>
      (!start && !end) || Boolean(start && end && start < end),
  );

const saveSchema = z.object({
  action: z.literal("save_changes"),
  version,
  payload: z.object({
    items: z
      .array(stopDraftSchema.and(z.object({ item_id: tripIdSchema })))
      .min(1)
      .max(50)
      .refine(
        (items) =>
          new Set(items.map((item) => item.item_id)).size === items.length,
      ),
  }),
});

export type Trip = z.infer<typeof tripSchema>;
export type TripStop = z.infer<typeof stopSchema>;
export type StopDraft = z.infer<typeof stopDraftSchema>;
export type TripSummary = z.infer<typeof librarySchema>["data"][number];
type TripApi = Pick<ReturnType<typeof createApiClient>, "get" | "patch">;

function ownedTrip(id: string, owner: string) {
  return {
    parse(value: unknown) {
      const { data } = z.object({ data: tripSchema }).parse(value);
      if (data.id !== id || data.user_id !== owner)
        throw new ApiError(404, "This itinerary is unavailable.");
      return data;
    },
  };
}

export function getTripLibrary(
  api: TripApi,
  owner: string,
  page: number,
  signal?: AbortSignal,
) {
  return api.get(
    `/api/v1/itineraries/library/?page=${positive.parse(page)}`,
    librarySchema,
    {
      auth: "required",
      owner,
      signal,
    },
  );
}

export function getTrip(
  api: TripApi,
  owner: string,
  id: string,
  signal?: AbortSignal,
) {
  return api.get(
    `/api/v1/itineraries/${tripIdSchema.parse(id)}/`,
    ownedTrip(id, owner),
    {
      auth: "required",
      owner,
      signal,
    },
  );
}

export async function saveTrip(
  api: TripApi,
  owner: string,
  trip: Trip,
  drafts: ReadonlyMap<string, StopDraft>,
  signal?: AbortSignal,
) {
  if (
    trip.user_id !== owner ||
    [...drafts.keys()].some((id) => !trip.items.some((item) => item.id === id))
  )
    throw new Error("Check the itinerary and its stops before saving.");
  const body = saveSchema.parse({
    action: "save_changes",
    version: trip.version,
    payload: {
      items: [...drafts].map(([item_id, draft]) => ({ ...draft, item_id })),
    },
  });
  const result = await api.patch(
    `/api/v1/itineraries/${tripIdSchema.parse(trip.id)}/`,
    ownedTrip(trip.id, owner),
    body,
    owner,
    signal,
  );
  if (
    result.version <= trip.version ||
    [...drafts].some(
      ([id, draft]) =>
        !result.items.some(
          (item) =>
            item.id === id &&
            item.notes === draft.notes &&
            item.start_time === draft.start_time &&
            item.end_time === draft.end_time,
        ),
    )
  )
    throw new ApiError(409, "The service did not confirm the edited stops.");
  return result;
}
