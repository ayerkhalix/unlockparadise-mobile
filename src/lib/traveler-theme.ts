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

export function resolveTravelerTheme(
  interests: readonly string[] | undefined,
): TravelerBadgeKind {
  return resolveTravelerBadge(interests ?? []).kind;
}

const cafe = {
  name: "Worth stopping for",
  empty: "Good discoveries take their time.",
};

const palawan = {
  name: "Your Palawan story",
  empty: "Keep the places that call to you.",
};

export const travelerThemes = {
  beach: {
    name: "Islands to discover",
    empty: "Your next shoreline is waiting.",
  },
  river: {
    name: "Follow the water",
    empty: "Make room for a quieter kind of adventure.",
  },
  mountain: {
    name: "A different point of view",
    empty: "Your next trail starts with a place.",
  },
  culture: {
    name: "Closer to Palawan",
    empty: "Find the places that tell its story.",
  },
  food: cafe,
  coffee: cafe,
  wildcard: palawan,
  neutral: palawan,
} as const;
