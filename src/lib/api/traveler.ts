import { z } from "zod";
import { ApiError, type createApiClient } from "./client";
import names from "./traveler-identities.json";

// The labels and bit order are shared with the website and its database mapping.
export const interestLabels = {
  beach: "Beaches & Islands",
  river: "Rivers & Waterfalls",
  mountain: "Mountain Hikes",
  culture: "Local Visits",
  food: "Food",
  coffee: "Coffee",
} as const;
export type TravelerInterest = keyof typeof interestLabels;
export const interestKeys = Object.keys(interestLabels) as TravelerInterest[];
const interest = z.enum(interestKeys);
export const paceLabels = {
  slow: "Slow & Easy",
  balanced: "A Little of Both",
  adventure: "Full Adventure",
} as const;
export const styleLabels = {
  hidden: "Hidden Gems",
  scenic: "Scenic Moments",
  outdoor: "Outdoor Challenges",
  food: "Food Discoveries",
  everything: "Everything, Please",
} as const;
export const companionLabels = {
  solo: "Solo",
  partner: "Partner",
  friends: "Friends",
  family: "Family",
  depends: "It Depends",
} as const;
const answers = z.object({
  interests: z
    .array(interest)
    .max(6)
    .refine((items) => new Set(items).size === items.length),
  pace: z
    .enum(Object.keys(paceLabels) as (keyof typeof paceLabels)[])
    .nullable(),
  style: z
    .enum(Object.keys(styleLabels) as (keyof typeof styleLabels)[])
    .nullable(),
  companion: z
    .enum(Object.keys(companionLabels) as (keyof typeof companionLabels)[])
    .nullable(),
  public_badges: z.boolean(),
});
const preference = answers.extend({
  user_id: z.uuid(),
  status: z.enum(["pending", "completed", "skipped", "dismissed"]),
  version: z.number().int().nonnegative(),
});
export type TravelAnswers = z.infer<typeof answers>;
export type TravelPreference = z.infer<typeof preference>;
export const emptyTravelAnswers: TravelAnswers = {
  interests: [],
  pace: null,
  style: null,
  companion: null,
  public_badges: false,
};

export function orderedTravelerInterests(selected: readonly string[]) {
  const keys = new Set(
    selected.flatMap((key) =>
      key === "island"
        ? ["beach"]
        : key === "waterfall"
          ? ["river"]
          : key === "nature"
            ? ["river", "mountain"]
            : [key],
    ),
  );
  return interestKeys.filter((key) => keys.has(key));
}

export function travelerTitle(selected: readonly string[]) {
  const keys = orderedTravelerInterests(selected);
  const mask = interestKeys.reduce(
    (sum, key, index) => (keys.includes(key) ? sum | (1 << index) : sum),
    0,
  );
  return names[String(mask) as keyof typeof names] ?? "Explorer";
}

export function travelerBadgeTitle(archetype: string) {
  if (archetype === "curious-explorer") return "Explorer";
  const mask =
    archetype === "wildcard" ? "63" : /^identity-(\d+)$/.exec(archetype)?.[1];
  return mask ? names[mask as keyof typeof names] : undefined;
}

function ownerResult(owner: string) {
  return {
    parse(value: unknown) {
      const { data } = z.object({ data: preference.nullable() }).parse(value);
      if (data && data.user_id !== owner)
        throw new ApiError(403, "Account could not be verified.");
      return data;
    },
  };
}
type Api = ReturnType<typeof createApiClient>;
export function getTraveler(api: Api, owner: string, signal?: AbortSignal) {
  return api.get("/api/v1/traveler/", ownerResult(owner), {
    auth: "required",
    owner,
    signal,
  });
}
export function saveTraveler(
  api: Api,
  owner: string,
  version: number,
  value: TravelAnswers | "skip",
  signal?: AbortSignal,
) {
  return api.write(
    "PUT",
    "/api/v1/traveler/",
    ownerResult(owner),
    value === "skip"
      ? { op: "skip", version }
      : { op: "complete", version, answers: answers.parse(value) },
    owner,
    signal,
  );
}
