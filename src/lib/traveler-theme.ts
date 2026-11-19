import {
  interestKeys,
  orderedTravelerInterests,
  travelerTitle,
  type TravelerInterest,
} from "./api/traveler";

export type TravelerBadgeKind = TravelerInterest | "wildcard" | "neutral";

export function resolveTravelerBadge(interests: readonly string[]) {
  const motifs = orderedTravelerInterests(interests);
  const kind: TravelerBadgeKind =
    motifs.length === interestKeys.length
      ? "wildcard"
      : (motifs[0] ?? "neutral");
  return { title: travelerTitle(motifs), kind, motifs };
}

export type TravelerTheme =
  "beach" | "river" | "mountain" | "culture" | "cafe" | "neutral";

// Match the website's identity bit order. The earliest selected interest wins.
// Food and coffee share one scenery family. Missing answers stay neutral.
export function resolveTravelerTheme(
  interests: readonly string[] | undefined,
): TravelerTheme {
  const [first] = orderedTravelerInterests(interests ?? []);
  if (first === "food" || first === "coffee") return "cafe";
  return first ?? "neutral";
}

export const travelerThemes = {
  beach: {
    name: "Islands to discover",
    empty: "Your next shoreline is waiting.",
    scene: 0,
  },
  river: {
    name: "Follow the water",
    empty: "Make room for a quieter kind of adventure.",
    scene: 1,
  },
  mountain: {
    name: "A different point of view",
    empty: "Your next trail starts with a place.",
    scene: 2,
  },
  culture: {
    name: "Closer to Palawan",
    empty: "Find the places that tell its story.",
    scene: 3,
  },
  cafe: {
    name: "Worth stopping for",
    empty: "Good discoveries take their time.",
    scene: 4,
  },
  neutral: {
    name: "Your Palawan story",
    empty: "Keep the places that call to you.",
    scene: 5,
  },
} as const;
