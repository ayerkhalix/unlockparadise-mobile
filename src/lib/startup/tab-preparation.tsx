import { useCallback } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { prepareCategoryPhotos } from "@/features/map/category-preparation";
import { mapCatalogOptions } from "@/features/places/queries";
import { publishedCategoriesForArea } from "@/lib/api/contracts";
import { useOnlineTask } from "@/lib/query/online-task";
import { useAccount } from "@/lib/query/provider";
import {
  collectionOptions,
  itineraryLibraryOptions,
} from "@/lib/query/travel-library";
import { spacing } from "@/theme";

// Estimate the default grid before Browse has measured its navigation and controls.
const browseChromeHeight =
  49 + 56 + 3 * 48 + 2 * spacing.md + spacing.sm + 2 * spacing.xs;

export function TabPreparation({ browsing }: { browsing: boolean }) {
  const client = useQueryClient();
  const { premium, verifiedOwner } = useAccount();
  const { width, height, fontScale } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const viewportHeight = Math.max(
    0,
    height - top - bottom - browseChromeHeight,
  );
  const prepareBrowse = useCallback(
    async (active: () => boolean) => {
      const catalog = await client.fetchQuery(mapCatalogOptions());
      if (active()) {
        await prepareCategoryPhotos(
          publishedCategoriesForArea(catalog),
          { width, fontScale, viewportHeight },
          false,
          active,
        );
      }
    },
    [client, fontScale, viewportHeight, width],
  );
  const prepareLibrary = useCallback(
    async (active: () => boolean) => {
      if (!verifiedOwner) return;
      const tasks = [
        () =>
          client.prefetchQuery(collectionOptions(verifiedOwner, "bucketlist")),
        () =>
          client.prefetchInfiniteQuery(itineraryLibraryOptions(verifiedOwner)),
        () =>
          client.prefetchQuery(collectionOptions(verifiedOwner, "portfolio")),
      ];
      for (const load of tasks) {
        if (!active()) return;
        await load();
      }
    },
    [client, verifiedOwner],
  );
  useOnlineTask(!browsing, prepareBrowse);
  useOnlineTask(premium && Boolean(verifiedOwner), prepareLibrary);
  return null;
}
