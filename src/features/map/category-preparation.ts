import { Image } from "expo-image";
import { PixelRatio } from "react-native";
import { config } from "@/lib/api/config";
import {
  displayPhotoDensity,
  photoRequestWidth,
  publicImageUrl,
} from "@/lib/media/public-image";
import {
  categoryGrid,
  categoryPageControlHeight,
  categoryPageSize,
  orderedCategories,
  type Categories,
} from "./category-grid";

const pending = new Map<string, Promise<unknown>>();

async function preparePhoto(url: string, active: () => boolean) {
  const existing = pending.get(url);
  if (existing) return existing;
  const download = async () => {
    if (await Image.getCachePathAsync(url).catch(() => null)) return;
    if (active()) await Image.prefetch(url, { cachePolicy: "disk" });
  };
  const task = download()
    .catch(() => {})
    .finally(() => pending.delete(url));
  pending.set(url, task);
  return task;
}

export async function prepareCategoryPhotos(
  categories: Categories,
  frame: { width: number; fontScale: number; viewportHeight: number },
  paged: boolean,
  active: () => boolean,
) {
  const ordered = orderedCategories(categories, true);
  const count = paged
    ? Math.min(categoryPageSize, ordered.length)
    : ordered.length;
  const { tileWidth, lastTileWidth, rowHeight } = categoryGrid(
    frame.width,
    frame.fontScale,
    count,
    paged,
    frame.viewportHeight -
      (paged && ordered.length > count ? categoryPageControlHeight : 0),
  );
  const density = displayPhotoDensity(PixelRatio.get(), false);
  const urls = new Set<string>();
  ordered.slice(0, Math.min(count, 8)).forEach((category, index) => {
    if (!category.image) return;
    const width = index === count - 1 ? lastTileWidth : tileWidth;
    const requestWidth = photoRequestWidth(
      width,
      width / rowHeight,
      category.imageAspectRatio,
      "cover",
    );
    const url = publicImageUrl(
      category.image,
      config.apiBaseUrl,
      requestWidth,
      density,
    );
    if (
      url &&
      !new URL(url).pathname.toLowerCase().startsWith("/api/previews/")
    )
      urls.add(url);
  });

  // Allow ongoing screen requests to share the connection with the warm-up.
  const queue = [...urls];
  for (let index = 0; index < queue.length && active(); index += 2) {
    await Promise.all(
      queue.slice(index, index + 2).map((url) => preparePhoto(url, active)),
    );
  }
}
