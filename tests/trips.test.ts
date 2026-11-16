import assert from "node:assert/strict";
import test from "node:test";
import {
  dayStops,
  itineraryDocument,
  itineraryPrintHtml,
  overlappingStops,
  timeError,
  tripDayDate,
  visitTime,
} from "../src/features/trips/model";
import { ApiError, createApiClient } from "../src/lib/api/client";
import {
  changeTrip,
  createTrip,
  deleteTrip,
  getPlanningPlaces,
  getTrip,
  getTripLibrary,
  saveTrip,
  tripDuration,
} from "../src/lib/api/trips";

const owner = "a14f7d31-5aee-4f8b-9812-d63c2c0a28a7";
const stranger = "b2176306-ea8a-4229-9f8a-23f88123f2bc";
const id = "73e6bdcb-05d3-4457-b95e-2ef4aa10d901";
const day = "7d28bba9-a8c8-444a-a226-8bd319d2bfad";
const stop = "ac32bf52-9a9e-4c96-8700-bf7e2e46dc03";
const trip = {
  id,
  user_id: owner,
  title: "Cove weekend",
  version: 5,
  start_date: "2026-11-30",
  end_date: "2026-12-01",
  itinerary_days: [{ id: day, day_number: 1 }],
  items: [
    {
      id: stop,
      day_id: day,
      position: 0,
      start_time: "08:00:00",
      end_time: "09:00:00",
      notes: "Bring water.",
      place: null,
    },
  ],
};

test("planner reads scoped library pages and saves notes and clocks in one owner-authenticated request", async () => {
  const draft = {
    notes: "Bring water.\nMeet at the gate.",
    start_time: "00:09",
    end_time: "12:00",
  };
  const requests: { url: string; init?: RequestInit }[] = [];
  const api = createApiClient({
    baseUrl: "https://api.example.com",
    getToken: async (value) => (value === owner ? "owner-token" : null),
    fetcher: async (url, init) => {
      requests.push({ url: String(url), init });
      if (String(url).includes("library/"))
        return Response.json({ data: [], page: 2, pages: 3 });
      return Response.json({
        data:
          init?.method === "PATCH"
            ? {
                ...trip,
                version: 7,
                items: [{ ...trip.items[0], ...draft, end_time: "12:00:00" }],
              }
            : trip,
      });
    },
  });
  assert.equal((await getTripLibrary(api, owner, 2)).page, 2);
  const loaded = await getTrip(api, owner, id);
  assert.equal(loaded.items[0].start_time, "08:00");
  const saved = await saveTrip(api, owner, loaded, new Map([[stop, draft]]));
  assert.deepEqual(
    {
      notes: saved.items[0].notes,
      start_time: saved.items[0].start_time,
      end_time: saved.items[0].end_time,
    },
    draft,
  );
  assert.equal(
    requests[0].url,
    "https://api.example.com/api/v1/itineraries/library/?page=2",
  );
  const init = requests[2].init;
  assert.equal(init?.method, "PATCH");
  assert.equal(
    new Headers(init?.headers).get("authorization"),
    "Bearer owner-token",
  );
  assert.equal(init?.credentials, "omit");
  assert.equal(init?.redirect, "error");
  assert.deepEqual(JSON.parse(String(init?.body)), {
    action: "save_changes",
    version: 5,
    payload: { items: [{ item_id: stop, ...draft }] },
  });
});

test("planner rejects wrong ownership and invalid drafts, and sends a conflicting save once", async () => {
  let writes = 0;
  const api = createApiClient({
    baseUrl: "https://api.example.com",
    getToken: async () => "token",
    fetcher: async (_, init) => {
      if (init?.method !== "PATCH") return Response.json({ data: trip });
      writes++;
      return Response.json({}, { status: 409 });
    },
  });
  await assert.rejects(
    getTrip(api, stranger, id),
    (error) => error instanceof ApiError && error.status === 404,
  );
  const loaded = await getTrip(api, owner, id);
  const draft = new Map([
    [stop, { notes: "Draft", start_time: "23:59", end_time: "00:00" }],
  ]);
  await assert.rejects(saveTrip(api, owner, loaded, draft));
  assert.equal(writes, 0);
  draft.get(stop)!.end_time = "23:59";
  draft.get(stop)!.start_time = "23:58";
  await assert.rejects(
    saveTrip(api, owner, loaded, draft),
    (error) => error instanceof ApiError && error.status === 409,
  );
  assert.equal(writes, 1);
  assert.equal(draft.get(stop)?.notes, "Draft");
});

test("schedule keeps day order independent of visit order and flags only overlapping same-day times", async () => {
  const loaded = await getTrip(
    createApiClient({
      baseUrl: "https://api.example.com",
      getToken: async () => "token",
      fetcher: async () => Response.json({ data: trip }),
    }),
    owner,
    id,
  );
  const a = loaded.items[0];
  const b = {
    ...a,
    id: "b",
    position: 1,
    start_time: "07:00",
    end_time: "08:01",
  };
  const c = {
    ...a,
    id: "c",
    position: 2,
    start_time: "09:00",
    end_time: "09:59",
  };
  const flexible = {
    ...a,
    id: "d",
    position: 3,
    start_time: null,
    end_time: null,
  };
  const otherDay = { ...a, id: "e", day_id: "other" };
  const items = [a, b, c, flexible, otherDay];
  assert.deepEqual([...overlappingStops(items)], [a.id, b.id]);
  assert.deepEqual(
    dayStops({ ...loaded, items }, day, true).map((item) => item.id),
    [b.id, a.id, c.id, flexible.id],
  );
  assert.equal(tripDayDate("2026-11-30", 2), "Dec 1");
  assert.equal(
    visitTime({ notes: "", start_time: "00:09", end_time: "12:00" }),
    "12:09 AM – 12:00 PM · 11h 51m",
  );
  assert.ok(timeError("08:00", null));
  assert.ok(timeError("08:00", "08:00"));
  assert.equal(timeError(null, null), null);
});

test("trip structure uses the owned trip version and area-bound catalog paths", async () => {
  const requests: { url: URL; method?: string; body?: unknown }[] = [];
  const api = createApiClient({
    baseUrl: "https://api.example.com",
    getToken: async (value) => (value === owner ? "owner-token" : null),
    fetcher: async (url, init) => {
      requests.push({
        url: new URL(String(url)),
        method: init?.method,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      assert.equal(
        new Headers(init?.headers).get("authorization"),
        "Bearer owner-token",
      );
      if (String(url).includes("planning-places/"))
        return Response.json({ data: [] });
      if (init?.method === "DELETE") return Response.json({ deleted: true });
      return Response.json({
        data: { ...trip, version: init?.method === "PATCH" ? 6 : 5 },
      });
    },
  });
  assert.equal(tripDuration("2028-02-29", "2028-03-01"), 2);
  assert.equal(tripDuration("2026-01-01", "2026-03-02"), null);
  const settings = {
    title: " Weekend ",
    notes: "",
    day_count: 2,
    start_date: "2026-11-30",
    end_date: "2026-12-01",
  };
  assert.throws(() => createTrip(api, owner, settings));
  assert.throws(() =>
    createTrip(api, owner, { ...settings, area_id: day, day_count: 1 }),
  );
  const created = await createTrip(api, owner, { ...settings, area_id: day });
  const reorder = {
    action: "reorder" as const,
    payload: { day_id: day, item_ids: [stop] },
  };
  await assert.rejects(() => changeTrip(api, stranger, created, reorder));
  const changed = await changeTrip(api, owner, created, reorder);
  await getPlanningPlaces(api, owner, id, { search: "Beach & Cove" });
  await deleteTrip(api, owner, changed);
  assert.deepEqual(
    requests.map(({ method }) => method),
    ["POST", "PATCH", undefined, "DELETE"],
  );
  assert.deepEqual(requests[0].body, {
    ...settings,
    title: "Weekend",
    area_id: day,
  });
  assert.deepEqual(requests[1].body, { ...reorder, version: 5 });
  assert.equal(requests[2].url.searchParams.get("trip"), id);
  assert.equal(requests[2].url.searchParams.get("search"), "Beach & Cove");
  assert.deepEqual(requests[3].body, { version: 6 });
});

test("itinerary export includes multiline notes and empty days and renders user content as text", async () => {
  const loaded = await getTrip(
    createApiClient({
      baseUrl: "https://api.example.com",
      getToken: async () => "token",
      fetcher: async () => Response.json({ data: trip }),
    }),
    owner,
    id,
  );
  const document = itineraryDocument({
    ...loaded,
    itinerary_days: [...loaded.itinerary_days, { id: "empty", day_number: 2 }],
    items: [
      { ...loaded.items[0], notes: "Bring water.\nMeet at <gate> & wait." },
    ],
  });
  assert.match(document, /Bring water\.\nMeet at <gate> & wait\./);
  assert.match(document, /Day 2 · Dec 1\nNo stops planned\./);
  assert.match(itineraryPrintHtml(document), /&lt;gate&gt; &amp; wait/);
});
