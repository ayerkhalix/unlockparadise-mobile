import { useSyncExternalStore } from "react";
import {
  createTutorialController,
  type TutorialGuide,
} from "@/lib/tutorial/controller";
import Storage from "@/lib/startup/settings-storage";

export type MapTip = "area" | "categories" | "marker" | "results";
export const mapGuide: TutorialGuide<MapTip> = {
  id: "map",
  steps: [
    {
      key: "area",
      title: "Choose an area",
      text: "Use the area selector to narrow the map and places to one part of Palawan.",
    },
    {
      key: "categories",
      title: "Browse by category",
      text: "Tap a category to see places nearby. Swipe the category row for more.",
    },
    {
      key: "marker",
      title: "Select a map marker",
      text: "Tap a visible area marker to center the map and browse that area.",
    },
    {
      key: "results",
      title: "Expand the results",
      text: "Tap Expand results for the full list. Open a place and drag the preview handle up on mobile.",
    },
  ],
};
export const mapTips = createTutorialController(mapGuide, Storage);
const initial = mapTips.getSnapshot();

export function useMapTips() {
  return useSyncExternalStore(
    mapTips.subscribe,
    mapTips.getSnapshot,
    () => initial,
  );
}
