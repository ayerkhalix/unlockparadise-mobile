import type { ViewStyle } from "react-native";
import type { CSSAnimationKeyframes } from "react-native-reanimated";
import type { IconName } from "@/components/icon";
import type { TravelerInterest } from "@/lib/api/traveler";
import type { TravelerBadgeKind } from "@/lib/traveler-theme";

export const travelerBadgeFonts = {
  TravelerRiver: require("../../assets/traveler/fonts/River.ttf"),
  TravelerCulture: require("../../assets/traveler/fonts/Culture.ttf"),
  TravelerFood: require("../../assets/traveler/fonts/Food.ttf"),
};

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
  image: number;
  y: `${number}%`;
  night: string;
  trim: string;
  font?: keyof typeof travelerBadgeFonts;
  size: number;
  tracking: number;
};

export const travelerBadgeStyles: Record<TravelerBadgeKind, BadgeStyle> = {
  beach: {
    image: require("../../assets/traveler/badges/beach.jpg"),
    y: "59%",
    night: "#052b31",
    trim: "#7be2dd",
    size: 24,
    tracking: -0.55,
  },
  river: {
    image: require("../../assets/traveler/badges/river.jpg"),
    y: "53%",
    night: "#071e2c",
    trim: "#8bc9d8",
    font: "TravelerRiver",
    size: 22,
    tracking: -0.65,
  },
  mountain: {
    image: require("../../assets/traveler/badges/mountain.jpg"),
    y: "53%",
    night: "#12291e",
    trim: "#bdcaa1",
    size: 25,
    tracking: -0.9,
  },
  culture: {
    image: require("../../assets/traveler/badges/culture.jpg"),
    y: "51%",
    night: "#27170f",
    trim: "#ecbd8b",
    font: "TravelerCulture",
    size: 25,
    tracking: -0.45,
  },
  food: {
    image: require("../../assets/traveler/badges/food.jpg"),
    y: "59%",
    night: "#2d190c",
    trim: "#ecc583",
    font: "TravelerFood",
    size: 22,
    tracking: -0.62,
  },
  coffee: {
    image: require("../../assets/traveler/badges/coffee.jpg"),
    y: "61%",
    night: "#2a190f",
    trim: "#dcbca2",
    size: 24,
    tracking: -0.25,
  },
  wildcard: {
    image: require("../../assets/traveler/badges/wildcard.jpg"),
    y: "56%",
    night: "#092a31",
    trim: "#ebcf93",
    size: 25,
    tracking: 0.1,
  },
  neutral: {
    image: require("../../assets/traveler/badges/neutral.jpg"),
    y: "61%",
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

function drift(
  x: number,
  y: number,
  peak: number,
): CSSAnimationKeyframes<ViewStyle> {
  return {
    from: { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }] },
    "48%": { opacity: peak },
    to: { opacity: 0, transform: [{ translateX: x }, { translateY: y }] },
  };
}

type ScenicEffect = {
  region: ViewStyle;
  gradient: string;
  duration: number;
  keyframes: CSSAnimationKeyframes<ViewStyle>;
};

const surf: ScenicEffect = {
  region: { left: "52%", right: "4%", top: "59%", height: "27%" },
  gradient:
    "linear-gradient(168deg, transparent 29%, rgba(153,249,255,0.4) 48%, transparent 68%)",
  duration: 2450,
  keyframes: drift(14, 8, 0.76),
};
const waterfall: ScenicEffect = {
  region: { left: "75%", right: "8%", top: "0%", height: "66%" },
  gradient:
    "linear-gradient(112deg, transparent 27%, rgba(204,247,255,0.54) 47%, transparent 68%)",
  duration: 1580,
  keyframes: drift(-5, 20, 0.82),
};
const steam: ScenicEffect = {
  region: { left: "69%", right: "9%", top: "18%", height: "43%" },
  gradient:
    "linear-gradient(105deg, transparent 32%, rgba(255,235,206,0.31) 49%, transparent 70%)",
  duration: 2700,
  keyframes: drift(5, -19, 0.88),
};
const lantern: ScenicEffect = {
  region: { left: "66%", right: "8%", top: "8%", height: "52%" },
  gradient:
    "linear-gradient(115deg, transparent 30%, rgba(255,182,102,0.30) 49%, transparent 64%)",
  duration: 2250,
  keyframes: drift(3, 0, 0.81),
};

export const travelerBadgeEffects: Record<
  TravelerBadgeKind,
  readonly ScenicEffect[]
> = {
  beach: [surf],
  river: [
    waterfall,
    { ...surf, duration: 2300, keyframes: drift(11, 2, 0.47) },
  ],
  mountain: [
    {
      region: { left: "47%", right: "4%", top: "31%", height: "30%" },
      gradient:
        "linear-gradient(175deg, transparent 22%, rgba(225,212,170,0.29) 51%, transparent 77%)",
      duration: 3400,
      keyframes: drift(19, -4, 0.78),
    },
  ],
  culture: [lantern],
  food: [
    {
      ...steam,
      region: { left: "68%", right: "4%", top: "23%", height: "44%" },
    },
  ],
  coffee: [steam],
  wildcard: [
    { ...surf, duration: 2700 },
    {
      ...waterfall,
      region: { left: "69%", right: "17%", top: "18%", height: "44%" },
    },
    {
      ...lantern,
      region: { left: "82%", right: "2%", top: "37%", height: "36%" },
    },
  ],
  neutral: [],
};
