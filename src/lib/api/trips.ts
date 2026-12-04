import { z } from "zod";
import { ApiError, type createApiClient } from "./client";

export const tripIdSchema = z.uuid();
const date = z.iso.date().nullable();
const count = z.number().int().nonnegative();
const positive = z.number().int().positive();
const version = positive;
const coordinates = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);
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
  place_id: tripIdSchema.optional(),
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
      id: tripIdSchema.optional(),
      coordinates: coordinates.nullish(),
      areaIds: z.array(tripIdSchema).optional(),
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
    area_id: tripIdSchema.nullish(),
    notes: z.string().optional(),
    capabilities: z.object({ reorder_days: z.boolean().optional() }).optional(),
    areas: z
      .object({
        name: z.string(),
        id: tripIdSchema.optional(),
        slug: z.string().optional(),
      })
      .nullish(),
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
      images: z.array(z.string()).optional(),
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

export function includesStop(trip: Trip, day: string, place: string) {
  return trip.items.some(
    (item) =>
      item.day_id === day && (item.place_id ?? item.place?.id) === place,
  );
}

export function existingStopDay(trip: Trip, place: string) {
  return trip.itinerary_days.find(({ id }) => includesStop(trip, id, place));
}
type TripApi = Pick<ReturnType<typeof createApiClient>, "get" | "patch">;
type TripWriter = Pick<ReturnType<typeof createApiClient>, "write">;

export const itineraryLibraryKey = (owner: string) =>
  ["account", owner, "trips", "library"] as const;
export const tripKey = (owner: string, id: string) =>
  ["account", owner, "trips", "detail", id] as const;

export function tripDuration(start: string | null, end: string | null) {
  if (
    !start ||
    !end ||
    !date.safeParse(start).success ||
    !date.safeParse(end).success
  )
    return null;
  const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
  return days >= 1 && days <= 60 ? days : null;
}

export const tripNotesLimit = 5000;

export const tripSettings = z
  .object({
    title: z.string().trim().min(1).max(120),
    notes: z.string().max(tripNotesLimit),
    area_id: tripIdSchema.optional(),
    start_date: date,
    end_date: date,
    day_count: positive.max(60),
  })
  .refine(
    (value) =>
      (!value.start_date && !value.end_date) ||
      value.day_count === tripDuration(value.start_date, value.end_date),
  );

const placeResult = z.object({
  id: tripIdSchema,
  title: z.string(),
  area: z.string(),
  category: z.string(),
  image: z.string().nullable(),
  accessibility: z.array(z.string()).nullish(),
  assets: z.array(z.string()).nullish(),
  travelMinutes: z.number().nonnegative().nullish(),
});

const areas = z.object({
  data: z.array(z.object({ id: tripIdSchema, name: z.string() })),
});

export type TripSettings = z.infer<typeof tripSettings>;
export type PlanningPlace = z.infer<typeof placeResult>;
export type TripMutation =
  | { action: "update"; payload: TripSettings }
  | { action: "add_day"; payload: Record<string, never> }
  | { action: "delete_day"; payload: { day_id: string } }
  | { action: "reorder_days"; payload: { day_ids: string[] } }
  | {
      action: "add";
      payload: {
        day_id: string;
        place_id: string;
        start_time?: string | null;
        end_time?: string | null;
      };
    }
  | {
      action: "restore";
      payload: StopDraft & {
        day_id: string;
        place_id: string;
        position: number;
      };
    }
  | { action: "move"; payload: { day_id: string; item_id: string } }
  | { action: "remove"; payload: { item_id: string } }
  | { action: "reorder"; payload: { day_id: string; item_ids: string[] } };

const tripResponse = z.object({ data: tripSchema });

function ownedTrip(id: string | undefined, owner: string) {
  return {
    parse(value: unknown) {
      const { data } = tripResponse.parse(value);
      if ((id && data.id !== id) || data.user_id !== owner)
        throw new ApiError(404, "This itinerary is unavailable.");
      return data;
    },
  };
}

export function getTripAreas(api: TripApi, signal?: AbortSignal) {
  return api.get("/api/v1/areas/", areas, { signal });
}

export function getPlanningPlaces(
  api: TripApi,
  owner: string,
  trip: string,
  filter: { search: string } | { category: string },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    trip: tripIdSchema.parse(trip),
    ...filter,
  });
  return api.get(
    `/api/v1/planning-places/?${params}`,
    z.object({ data: z.array(placeResult) }),
    { auth: "required", owner, signal },
  );
}

export function createTrip(
  api: TripWriter,
  owner: string,
  settings: TripSettings,
  signal?: AbortSignal,
) {
  const body = tripSettings.parse(settings);
  tripIdSchema.parse(body.area_id);
  return api.write(
    "POST",
    "/api/v1/itineraries/",
    ownedTrip(undefined, owner),
    body,
    owner,
    signal,
  );
}

export async function changeTrip(
  api: TripApi,
  owner: string,
  trip: Trip,
  change: TripMutation,
  signal?: AbortSignal,
) {
  if (trip.user_id !== owner)
    throw new ApiError(404, "This itinerary is unavailable.");
  const result = await api.patch(
    `/api/v1/itineraries/${tripIdSchema.parse(trip.id)}/`,
    ownedTrip(trip.id, owner),
    { ...change, version: trip.version },
    owner,
    signal,
  );
  if (result.version <= trip.version)
    throw new ApiError(409, "The service did not confirm this change.");
  if (
    change.action === "reorder_days" &&
    (result.itinerary_days.length !== change.payload.day_ids.length ||
      result.itinerary_days.some(
        ({ id, day_number }) => change.payload.day_ids[day_number - 1] !== id,
      ))
  )
    throw new ApiError(
      409,
      "The service did not confirm the day order. Reload and try again.",
    );
  return result;
}

export async function addTripStop(
  api: TripApi,
  owner: string,
  trip: Trip,
  day: string,
  place: string,
  draft: StopDraft,
  signal?: AbortSignal,
) {
  const { notes, start_time, end_time } = stopDraftSchema.parse(draft);
  const existing = existingStopDay(trip, place);
  if (existing)
    throw new ApiError(
      409,
      `This destination is already on Day ${existing.day_number}.`,
    );
  if (!trip.itinerary_days.some(({ id }) => id === day))
    throw new ApiError(409, "This day is unavailable. Reload and try again.");
  const stop = {
    day_id: day,
    place_id: tripIdSchema.parse(place),
    start_time,
    end_time,
  };
  const result = await changeTrip(
    api,
    owner,
    trip,
    notes.trim()
      ? {
          // Restore uses the canonical add operation and sets the note in
          // the same owner- and version-checked transaction.
          action: "restore",
          payload: {
            ...stop,
            notes,
            position: Math.min(
              49,
              trip.items.filter(({ day_id }) => day_id === day).length,
            ),
          },
        }
      : { action: "add", payload: stop },
    signal,
  );
  const saved = result.items.find(
    (item) =>
      item.day_id === day && (item.place_id ?? item.place?.id) === place,
  );
  if (
    !saved ||
    saved.start_time !== start_time ||
    saved.end_time !== end_time ||
    saved.notes !== (notes.trim() ? notes : "")
  )
    throw new ApiError(
      409,
      "The service did not confirm the stop details. Reload and try again.",
    );
  return result;
}

export function deleteTrip(
  api: TripWriter,
  owner: string,
  trip: Trip,
  signal?: AbortSignal,
) {
  if (trip.user_id !== owner)
    throw new ApiError(404, "This itinerary is unavailable.");
  return api.write(
    "DELETE",
    `/api/v1/itineraries/${tripIdSchema.parse(trip.id)}/`,
    z.object({ deleted: z.literal(true) }),
    { version: trip.version },
    owner,
    signal,
  );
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
