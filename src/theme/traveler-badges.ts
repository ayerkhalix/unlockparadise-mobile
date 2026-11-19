import type { IconName } from "@/components/icon";
import type { TravelerInterest } from "@/lib/api/traveler";
import type { TravelerBadgeKind } from "@/lib/traveler-theme";
import { travelerTypefaces } from "./typefaces";

export const badgeFrame = {
  width: 440,
  minHeight: 62,
  radius: 36,
  ink: "#fff9ee",
  scrim:
    "linear-gradient(90deg, rgba(4,17,22,0.49) 0%, rgba(4,17,22,0.30) 57%, rgba(4,17,22,0) 100%)",
  strongScrim:
    "linear-gradient(90deg, rgba(4,17,22,0.72) 0%, rgba(4,17,22,0.60) 63%, rgba(4,17,22,0.34) 100%)",
} as const;

type BadgeStyle = {
  night: string;
  trim: string;
  font?: keyof typeof travelerTypefaces;
  uppercase?: true;
  size: number;
  tracking: number;
};

export const travelerBadgeStyles: Record<TravelerBadgeKind, BadgeStyle> = {
  beach: {
    night: "#052b31",
    trim: "#7be2dd",
    font: "script",
    size: 24,
    tracking: 0,
  },
  river: {
    night: "#071e2c",
    trim: "#8bc9d8",
    font: "script",
    size: 24,
    tracking: 0,
  },
  mountain: {
    night: "#12291e",
    trim: "#bdcaa1",
    font: "alpine",
    uppercase: true,
    size: 25,
    tracking: 1.1,
  },
  culture: {
    night: "#27170f",
    trim: "#ecbd8b",
    font: "heritage",
    size: 25,
    tracking: 0.3,
  },
  food: {
    night: "#2d190c",
    trim: "#ecc583",
    font: "heritage",
    size: 25,
    tracking: 0,
  },
  coffee: {
    night: "#2a190f",
    trim: "#dcbca2",
    font: "script",
    size: 24,
    tracking: 0,
  },
  wildcard: {
    night: "#092a31",
    trim: "#ebcf93",
    font: "alpine",
    uppercase: true,
    size: 25,
    tracking: 1,
  },
  neutral: {
    night: "#151e35",
    trim: "#b7bad9",
    size: 24,
    tracking: -0.32,
  },
};

export const travelerMotifIcons = {
  beach: "beach",
  river: "river",
  mountain: "hike",
  culture: "pin",
  food: "food",
  coffee: "coffee",
} satisfies Record<TravelerInterest, IconName>;
