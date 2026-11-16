import type { StopDraft, Trip, TripStop } from "@/lib/api/trips";

const calendarDate = new Intl.DateTimeFormat("en-PH", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const libraryDate = new Intl.DateTimeFormat("en-PH", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function tripDates(start: string | null, end: string | null) {
  if (!start || !end) return "Flexible dates";
  const first = libraryDate.format(new Date(start + "T00:00:00Z"));
  if (start === end) return first;
  return `${first} – ${libraryDate.format(new Date(end + "T00:00:00Z"))}`;
}

export function tripDayDate(start: string | null, day: number) {
  if (!start) return null;
  const date = new Date(start + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + day - 1);
  return calendarDate.format(date);
}

export function clockLabel(time: string) {
  const hour = Number(time.slice(0, 2));
  return `${hour % 12 || 12}:${time.slice(3, 5)} ${hour >= 12 ? "PM" : "AM"}`;
}

export function timeError(start: string | null, end: string | null) {
  if (!start && !end) return null;
  const valid = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!start || !end) return "Choose a start and end time, or clear both.";
  if (!valid.test(start) || !valid.test(end)) return "Enter times as HH:mm.";
  if (end <= start)
    return "Choose an end time after the start on the same day.";
  return null;
}

export function visitTime({ start_time: start, end_time: end }: StopDraft) {
  if (timeError(start, end)) return "Check visit time";
  if (!start || !end) return "Flexible visit";
  const minutes = (time: string) =>
    Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const duration = minutes(end) - minutes(start);
  const hours = Math.floor(duration / 60);
  const remainder = duration % 60;
  const length = [hours && `${hours}h`, remainder && `${remainder}m`]
    .filter(Boolean)
    .join(" ");
  return `${clockLabel(start)} – ${clockLabel(end)} · ${length}`;
}

export function dayStops(trip: Trip, day: string, schedule = false) {
  return trip.items
    .filter((stop) => stop.day_id === day)
    .sort(
      (a, b) =>
        (schedule
          ? (a.start_time ?? "24:00").localeCompare(b.start_time ?? "24:00")
          : 0) ||
        a.position - b.position ||
        a.id.localeCompare(b.id),
    );
}

export function overlappingStops(stops: TripStop[]) {
  const timed = new Map<
    string,
    (TripStop & { start_time: string; end_time: string })[]
  >();
  for (const stop of stops) {
    const { start_time, end_time } = stop;
    if (!start_time || !end_time || timeError(start_time, end_time)) continue;
    const group = timed.get(stop.day_id) ?? [];
    group.push({ ...stop, start_time, end_time });
    timed.set(stop.day_id, group);
  }
  const overlaps = new Set<string>();
  for (const day of timed.values()) {
    for (const [index, a] of day.entries()) {
      for (const b of day.slice(index + 1)) {
        if (a.start_time < b.end_time && b.start_time < a.end_time) {
          overlaps.add(a.id);
          overlaps.add(b.id);
        }
      }
    }
  }
  return overlaps;
}

export function itineraryDocument(trip: Trip) {
  const lines = [
    trip.title,
    [trip.areas?.name, tripDates(trip.start_date, trip.end_date)]
      .filter(Boolean)
      .join(" · "),
    "All visit times are local to Palawan.",
  ];
  if (trip.notes?.trim()) lines.push("", trip.notes);
  for (const day of trip.itinerary_days) {
    const date = tripDayDate(trip.start_date, day.day_number);
    lines.push("", `Day ${day.day_number}${date ? ` · ${date}` : ""}`);
    const stops = dayStops(trip, day.id, true);
    if (!stops.length) lines.push("No stops planned.");
    for (const stop of stops) {
      lines.push(
        `${stop.place?.title ?? "Destination unavailable"} · ${visitTime(stop)}`,
      );
      if (stop.notes.trim()) lines.push(stop.notes);
    }
  }
  return lines.join("\n");
}

export function itineraryPrintHtml(content: string) {
  const escaped = content
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<!doctype html><html><head><meta charset="utf-8"><style>body{font:15px/1.55 system-ui,sans-serif;color:#102b32;margin:36px}main{white-space:pre-wrap;overflow-wrap:anywhere}</style></head><body><main>${escaped}</main></body></html>`;
}
