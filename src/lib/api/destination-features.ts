export const destinationFeatures = {
  sunset: { value: "Sunset view", label: "Sunset" },
  sunrise: { value: "Sunrise view", label: "Sunrise" },
  kubo: { value: "Kubo rentals", label: "Kubo rentals" },
  beach: { value: "Beach activities", label: "Beach activities" },
  water: { value: "Water activities", label: "Water activities" },
  surf: { value: "Surfing spot", label: "Surf" },
  accommodation: { value: "Accommodation available", label: "Accommodation" },
  food: { value: "Food", label: "Food" },
  activities: { value: "Activities", label: "Activities" },
  rivers: { value: "Rivers", label: "Rivers" },
  waterfalls: { value: "Waterfalls", label: "Waterfalls" },
  experience: { value: "Experience", label: "Experience" },
  culture: { value: "Culture", label: "Culture" },
  souvenirs: { value: "Souvenirs", label: "Souvenirs" },
} as const;

type Feature = keyof typeof destinationFeatures;
const featureOrder = Object.keys(destinationFeatures) as Feature[];
const freshwater = [
  "sunset",
  "sunrise",
  "kubo",
  "food",
  "accommodation",
  "activities",
] as const;
const shared: readonly Feature[] = [
  "sunset",
  "sunrise",
  "surf",
  "accommodation",
];
const categoryFeatures: Record<string, readonly Feature[]> = {
  beaches: [
    "sunset",
    "sunrise",
    "kubo",
    "beach",
    "water",
    "surf",
    "accommodation",
    "food",
  ],
  islands: [
    "sunset",
    "sunrise",
    "kubo",
    "water",
    "beach",
    "accommodation",
    "food",
  ],
  rivers: freshwater,
  waterfalls: freshwater,
  "mountain-hikes": ["rivers", "waterfalls", "sunset", "sunrise"],
  others: ["experience", "culture", "souvenirs", "food", "sunset", "sunrise"],
};

export function featuresForCategories(categories: readonly string[] = []) {
  const keys = categories.length
    ? [
        ...new Set(
          categories.flatMap(
            (category) => categoryFeatures[category] ?? shared,
          ),
        ),
      ]
    : featureOrder;
  return keys.map((key) => ({ key, ...destinationFeatures[key] }));
}

const slug = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
const featureKeys = new Map(
  featureOrder.flatMap((key) =>
    [destinationFeatures[key].value, destinationFeatures[key].label].map(
      (value) => [slug(value), slug(destinationFeatures[key].value)] as const,
    ),
  ),
);

export function destinationFeatureKey(value: string) {
  const normalized = slug(value);
  return featureKeys.get(normalized) ?? normalized;
}
