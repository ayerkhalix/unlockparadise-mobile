import type { IconName } from "@/components/icon";

const assetIcons: Record<string, IconName> = {
  "sunrise view": "sunrise",
  "sunset view": "sunset",
  "surfing spot": "surf",
  "accommodation available": "stay",
  culture: "culture",
  activities: "activity",
  food: "food",
};

export function assetIcon(asset: string, fallback: IconName = "compass") {
  return assetIcons[asset.trim().toLowerCase()] ?? fallback;
}

export function transportIcon(mode: string): IconName {
  if (/motorcycle|scooter|motorbike/i.test(mode)) return "motorcycle";
  if (/boat|ferry|bangka/i.test(mode)) return "islands";
  if (/hike|trek/i.test(mode)) return "hike";
  if (/walk|foot/i.test(mode)) return "walk";
  if (/bus|jeep|van|shuttle/i.test(mode)) return "bus";
  if (/car|taxi|tricycle|4x4|road/i.test(mode)) return "transport";
  return "compass";
}
