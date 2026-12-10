import { Image, type ImageRef } from "expo-image";
import type { ComponentProps } from "react";

export const tourMap = require("../../../assets/welcome/tour-map.svg");
const canigaran = require("../../../assets/feature-previews/canigaran-beach.webp");
const cowrie = require("../../../assets/welcome/palawan-islands.webp");
const nagtabon = require("../../../assets/welcome/nagtabon-beach.webp");
const salakot = require("../../../assets/welcome/salakot-falls.webp");
const viewDeck = require("../../../assets/welcome/nagtabon-view-deck.webp");

export const tourCategories = [
  ["Beaches", canigaran],
  ["Islands", cowrie],
  ["Waterfalls", require("../../../assets/welcome/bonton-falls.webp")],
  ["Mountain Hikes", require("../../../assets/welcome/mt-magarwak.webp")],
  ["Local Visits", require("../../../assets/welcome/pops-district.webp")],
  ["Coffee", require("../../../assets/welcome/cafe-athena.webp")],
] as const;

export const tourBeaches = [
  { title: "Canigaran Beach", image: canigaran, travel: "10 min" },
  {
    title: "Hartman Beach",
    image: require("../../../assets/welcome/hartman-beach.webp"),
    travel: "10 min",
  },
  {
    title: "B.M Beach",
    image: require("../../../assets/welcome/b-m-beach.webp"),
    travel: "10 min",
  },
  { title: "Nagtabon Beach", image: nagtabon, travel: "40 min" },
] as const;

export const tourStops = [
  {
    name: "Canigaran Beach",
    category: "Beaches",
    image: canigaran,
    start: "09:00",
    end: "10:30",
    notes: "Bring a towel and drinking water.",
  },
  {
    name: "Salakot Falls",
    category: "Waterfalls",
    image: salakot,
    start: "12:00",
    end: "13:00",
    notes: "Pack a change of clothes.",
  },
  {
    name: "Nagtabon View Deck",
    category: "Local Visits",
    image: viewDeck,
    start: "14:00",
    end: "15:00",
    notes: "Leave time for photos at the lookout.",
  },
] as const;

export const tourBucketlist = [
  { title: "Canigaran Beach", category: "Beaches", image: canigaran },
  { title: "Cowrie Island", category: "Islands", image: cowrie },
  {
    title: "Calampinay River Lagoon",
    category: "Rivers",
    image: require("../../../assets/feature-previews/calampinay-river-lagoon.webp"),
  },
  { title: "Nagtabon Beach", category: "Beaches", image: nagtabon },
  { title: "Salakot Falls", category: "Waterfalls", image: salakot },
] as const;

export const tourVisits = [
  ["Cowrie Island", cowrie],
  ["Canigaran Beach", canigaran],
] as const;
export const tourUnlockedVisit = {
  title: "Nagtabon View Deck",
  image: viewDeck,
} as const;

const imagesByStep = [
  [tourMap],
  [
    ...tourCategories.map(([, image]) => image),
    ...tourBeaches.map(({ image }) => image),
  ],
  tourStops.map(({ image }) => image),
  tourBucketlist.map(({ image }) => image),
  [...tourVisits.map(([, image]) => image), tourUnlockedVisit.image],
  [],
  [],
] as const;

// The cold-launch gate waits for the art visible at the start of the chapter.
export const firstPaintImages = [
  1,
  tourCategories.length,
  1,
  1,
  tourVisits.length,
  0,
  0,
] as const;
export type WelcomeImages = readonly (ImageRef | undefined)[];
export type ReportWelcomeImage = (index: number) => void;

export function loadWelcomeImages(step: number): Promise<WelcomeImages> {
  return Promise.all(
    imagesByStep[step].map((source) =>
      Image.loadAsync(source, { maxWidth: 1280, maxHeight: 1280 }).catch(
        () => undefined,
      ),
    ),
  );
}

export function SceneImage({
  index,
  onReady,
  ...props
}: ComponentProps<typeof Image> & {
  index: number;
  onReady?: ReportWelcomeImage;
}) {
  const report = onReady ? () => onReady(index) : undefined;
  return (
    <Image
      {...props}
      cachePolicy="memory"
      onDisplay={report}
      onError={report}
    />
  );
}
