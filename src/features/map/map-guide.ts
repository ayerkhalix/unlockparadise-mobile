import type { TutorialGuide } from "@/lib/tutorial/controller";

export type MapTip = "area" | "categories" | "marker" | "results";
export const mapGuide: TutorialGuide<MapTip> = {
  id: "map",
  steps: [
    {
      key: "area",
      title: "Choose an area",
      text: "Tap El Nido, Puerto North, Puerto Princesa City, or Puerto South on the map to explore that area.",
    },
    {
      key: "categories",
      title: "Browse by category",
      text: "Scroll down through the categories and tap one to see places in that area.",
    },
    {
      key: "marker",
      title: "Return to the island view",
      text: "Close Explore Palawan to return to your previous view of the map.",
    },
    {
      key: "results",
      title: "Browse destinations",
      text: "Open Destinations to browse by area and category. Scroll down for more places, or tap the photo count to change pictures.",
    },
  ],
};
