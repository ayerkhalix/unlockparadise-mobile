import type { PlaceDetail } from "@/lib/api/places";

type Guide = NonNullable<PlaceDetail["place_details"]>;
type Leg = NonNullable<Guide["travel_legs"]>[number];

export function journeyLegs(guide: Guide, destination: string): Leg[] {
  if (guide.travel_legs?.length) return guide.travel_legs;
  if (
    !guide.boat_required &&
    !guide.departure_port?.trim() &&
    guide.road_minutes == null &&
    guide.boat_minutes == null
  )
    return [];
  const from =
    guide.journey_start?.trim() ||
    guide.starting_point?.trim() ||
    "Starting point";
  const port = guide.departure_port?.trim() || "Departure point";
  return [
    { mode: "Road", from, to: port, minutes: guide.road_minutes },
    { mode: "Boat", from: port, to: destination, minutes: guide.boat_minutes },
  ];
}

export function journeyTotal(legs: Leg[]) {
  if (!legs.length || legs.some(({ minutes }) => minutes == null)) return null;
  return legs.reduce(
    (total, leg) => ({
      min: total.min + (leg.minutes ?? 0),
      max: total.max + (leg.max_minutes ?? leg.minutes ?? 0),
    }),
    { min: 0, max: 0 },
  );
}

export function legDuration(min: number, max = min) {
  if (max < 60) return min === max ? `${min} min` : `${min}–${max} min`;
  function duration(value: number) {
    if (value < 60) return `${value} min`;
    const hours = Math.floor(value / 60);
    const remainder = value % 60;
    return remainder ? `${hours} hr ${remainder} min` : `${hours} hr`;
  }
  return min === max ? duration(min) : `${duration(min)} – ${duration(max)}`;
}
