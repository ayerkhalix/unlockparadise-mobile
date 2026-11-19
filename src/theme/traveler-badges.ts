import type { ViewStyle } from "react-native";
import type { CSSAnimationKeyframes } from "react-native-reanimated";
import type { IconName } from "@/components/icon";
import type { TravelerInterest } from "@/lib/api/traveler";
import type { TravelerBadgeKind } from "@/lib/traveler-theme";

export const travelerBadgeFonts = {
  TravelerRiver: require("../../assets/traveler/fonts/River.ttf"),
  TravelerMountain: require("../../assets/traveler/fonts/Mountain.ttf"),
  TravelerCulture: require("../../assets/traveler/fonts/Culture.ttf"),
  TravelerFood: require("../../assets/traveler/fonts/Food.ttf"),
  TravelerCoffee: require("../../assets/traveler/fonts/Coffee.ttf"),
  TravelerWildcard: require("../../assets/traveler/fonts/Wildcard.ttf"),
};

type BadgeStyle = {
  // Ink, paper, and trim in each appearance.
  light: readonly [string, string, string];
  dark: readonly [string, string, string];
  font?: keyof typeof travelerBadgeFonts;
  radius: number;
  size: number;
  tracking: number;
};

export const travelerBadgeStyles: Record<TravelerBadgeKind, BadgeStyle> = {
  beach: {
    light: ["#11524d", "#e3f2e9", "#9bcbbb"],
    dark: ["#b9eddb", "#143d39", "#437b70"],
    radius: 15,
    size: 18,
    tracking: -0.4,
  },
  river: {
    light: ["#174763", "#e3f2f8", "#91becf"],
    dark: ["#c1ecfc", "#142f43", "#416f8a"],
    font: "TravelerRiver",
    radius: 13,
    size: 17,
    tracking: -0.4,
  },
  mountain: {
    light: ["#35472a", "#e9eedd", "#a5b58a"],
    dark: ["#dcebb6", "#303b29", "#6d7e53"],
    font: "TravelerMountain",
    radius: 6,
    size: 22,
    tracking: 0.45,
  },
  culture: {
    light: ["#6c312d", "#f7e7df", "#d5a098"],
    dark: ["#f7c7b9", "#422d30", "#875f5a"],
    font: "TravelerCulture",
    radius: 8,
    size: 21,
    tracking: 0,
  },
  food: {
    light: ["#68431f", "#f7eddb", "#d8b881"],
    dark: ["#f5d6a1", "#423523", "#927748"],
    font: "TravelerFood",
    radius: 17,
    size: 17,
    tracking: -0.4,
  },
  coffee: {
    light: ["#533a36", "#f1e8df", "#c9aea0"],
    dark: ["#e9cec0", "#372b2b", "#826764"],
    font: "TravelerCoffee",
    radius: 9,
    size: 15,
    tracking: -0.55,
  },
  wildcard: {
    light: ["#33452e", "#eef0df", "#a7b493"],
    dark: ["#f2e4b4", "#27352c", "#75866a"],
    font: "TravelerWildcard",
    radius: 12,
    size: 18,
    tracking: -0.55,
  },
  neutral: {
    light: ["#40596a", "#ecf2f4", "#c3d2da"],
    dark: ["#c8dae3", "#213642", "#526b79"],
    radius: 10,
    size: 17,
    tracking: 0,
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

export const travelerMotifMotion = {
  beach: {
    duration: 2200,
    frames: {
      from: { transform: [{ rotate: "0deg" }] },
      "32%": { transform: [{ rotate: "-11deg" }] },
      "68%": { transform: [{ rotate: "8deg" }] },
      to: { transform: [{ rotate: "0deg" }] },
    },
  },
  river: {
    duration: 1600,
    frames: {
      from: { transform: [{ translateX: -15 }] },
      to: { transform: [{ translateX: 0 }] },
    },
  },
  mountain: {
    duration: 1750,
    frames: {
      from: { transform: [{ translateY: 0 }] },
      "42%": { transform: [{ translateY: -4 }] },
      to: { transform: [{ translateY: 0 }] },
    },
  },
  culture: {
    duration: 1200,
    frames: {
      from: { opacity: 1, transform: [{ scale: 1 }] },
      "34%": { opacity: 0.62, transform: [{ scale: 0.82 }] },
      "58%": { opacity: 1, transform: [{ scale: 1.08 }] },
      to: { opacity: 1, transform: [{ scale: 1 }] },
    },
  },
  food: {
    duration: 1900,
    frames: {
      from: { transform: [{ rotate: "0deg" }] },
      "48%": { transform: [{ rotate: "17deg" }] },
      to: { transform: [{ rotate: "0deg" }] },
    },
  },
  coffee: {
    duration: 1700,
    frames: {
      from: { opacity: 0.32, transform: [{ translateY: 2 }] },
      "45%": { opacity: 1 },
      to: { opacity: 0.32, transform: [{ translateY: -3 }] },
    },
  },
} satisfies Record<
  TravelerInterest,
  { duration: number; frames: CSSAnimationKeyframes<ViewStyle> }
>;
