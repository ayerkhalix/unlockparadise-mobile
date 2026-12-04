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

export function tripDates(
  start: string | null,
  end: string | null,
  compact = false,
) {
  if (!start || !end) return "Flexible dates";
  const first = libraryDate.format(new Date(start + "T00:00:00Z"));
  if (start === end) return first;
  const last = libraryDate.format(new Date(end + "T00:00:00Z"));
  if (compact && start.slice(0, 4) === end.slice(0, 4)) {
    return `${calendarDate.format(new Date(start + "T00:00:00Z"))} – ${last}`;
  }
  return `${first} – ${last}`;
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
    "All visit times are local to Palawan (UTC+8).",
  ];
  if (trip.notes?.trim()) lines.push("", trip.notes);
  for (const day of trip.itinerary_days) {
    const date = tripDayDate(trip.start_date, day.day_number);
    lines.push("", `Day ${day.day_number}${date ? ` · ${date}` : ""}`);
    const stops = dayStops(trip, day.id);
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

function escapeHtml(content: string) {
  return content
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function itineraryPrintHtml(trip: Trip) {
  const notes = (value?: string) =>
    value?.trim() ? `<p class="notes">${escapeHtml(value)}</p>` : "";
  const schedule = trip.itinerary_days
    .map((day) => {
      const date = tripDayDate(trip.start_date, day.day_number);
      const stops = dayStops(trip, day.id);
      const conflicts = overlappingStops(stops);
      const entries = stops
        .map((stop) => {
          const place = stop.place;
          const location = [place?.area, place?.category]
            .filter(Boolean)
            .join(" · ");
          return `<li><h3>${escapeHtml(place?.title || "Place unavailable")}</h3>
        <p>${escapeHtml(visitTime(stop))}${conflicts.has(stop.id) ? " · Overlapping time — review your schedule" : ""}</p>
        ${location ? `<p>${escapeHtml(location)}</p>` : ""}${notes(stop.notes)}</li>`;
        })
        .join("");
      return `<section><h2>Day ${day.day_number}${date ? ` · ${escapeHtml(date)}` : ""}</h2>
      ${entries ? `<ol>${entries}</ol>` : "<p>No stops planned.</p>"}</section>`;
    })
    .join("");

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
    @page { margin: 15mm; }
    body { font: 15px/1.55 system-ui,sans-serif; color: #183d42; }
    article { overflow-wrap: anywhere; }
    .brand { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; }
    .brand svg { width: 36px; height: 36px; padding: 6px; background: #102a35; border-radius: 8px; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    .brand small { display: block; }
    .brand strong { font-size: 18px; }
    h1,h2,h3 { line-height: 1.25; }
    h1 { font-size: 30px; margin: 0 0 8px; }
    h2 { font-size: 22px; margin: 28px 0 8px; break-after: avoid; }
    h3 { font-size: 17px; margin: 0; break-after: avoid; }
    p { margin: 4px 0; }
    li { padding: 7px 0; break-inside: avoid; }
    .notes { white-space: pre-wrap; }
    footer { border-top: 1px solid #cbd3cb; margin-top: 24px; padding-top: 12px; font-size: 13px; }
  </style></head><body><article>
    <header><div class="brand">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 36" fill="none" aria-hidden="true">
        <g stroke="#e7bd6a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M8 13V8a6 6 0 0 1 12 0v5"/>
          <rect x="3" y="11" width="22" height="23" rx="10"/>
          <path d="M11 31c0-6 1-10 3-13m0 0c-3-3-6-2-8 0m8 0c3-3 6-2 8 0m-8 0c-4 0-7 3-7 6m7-6c4 0 7 3 7 6m-7-6c3 3 4 7 4 11"/>
        </g>
      </svg>
      <div><strong>Unlock Paradise</strong><small>Your Palawan itinerary</small></div>
    </div><h1>${escapeHtml(trip.title)}</h1><p>${escapeHtml(tripDates(trip.start_date, trip.end_date))}</p>
    <p>All visit times are local to Palawan (UTC+8).</p>${notes(trip.notes)}</header>
    ${schedule}
    <footer>Unlock Paradise · unlockparadise.ph · Visit times do not include travel between destinations.</footer>
  </article></body></html>`;
}
