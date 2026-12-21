import { Image } from "expo-image";
import { PixelRatio } from "react-native";
import { config } from "@/lib/api/config";
import { publicPhotos, type PlaceSummary } from "@/lib/api/places";
import { displayPhotoDensity, publicImageUrl } from "./public-image";
import { createPhotoQueue } from "./photo-queue";

export const preparePublicPhoto = createPhotoQueue(async (url, active) => {
  const parsed = new URL(url);
  if (
    parsed.origin !== config.apiBaseUrl ||
    !/^\/(?:api\/(?:media|previews)\/|_next\/image$)/.test(parsed.pathname)
  )
    return;
  const preview = parsed.pathname.startsWith("/api/previews/");
  if (!preview && (await Image.getCachePathAsync(url).catch(() => null)))
    return;
  if (active())
    await Image.prefetch(url, { cachePolicy: preview ? "memory" : "disk" });
});

export async function preparePlaceCovers(
  places: readonly PlaceSummary[],
  width: number,
  active: () => boolean,
) {
  if (!active()) return;
  const density = displayPhotoDensity(PixelRatio.get(), false);
  await Promise.all(
    places.slice(0, 3).map((place) => {
      const cover = publicPhotos(place)[0];
      const url =
        cover &&
        publicImageUrl(cover.source, config.apiBaseUrl, width, density);
      return url && preparePublicPhoto(url, active);
    }),
  );
}
