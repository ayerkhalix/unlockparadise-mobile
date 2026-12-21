import { useCallback, useEffect } from "react";
import { useOnlineTask } from "@/lib/query/online-task";
import { preparePublicPhoto } from "@/lib/media/warm-photos";
import { coverWindow, galleryWindow } from "@/lib/media/photo-queue";
import { useQuery, type QueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { mediaPhotos, type PlaceSummary } from "@/lib/api/places";
import { PixelRatio, Platform } from "react-native";
import { z } from "zod";
import { config } from "@/lib/api/config";
import { ApiError } from "@/lib/api/client";
import {
  isPublicDestinationFile,
  galleryFreshTime,
  protectedImageLocation,
} from "@/lib/media/protected-image";
import {
  displayPhotoDensity,
  preparedWidth,
  publicImageUrl,
} from "@/lib/media/public-image";
import { api, useAccount } from "@/lib/query/provider";

const response = z.object({
  data: z.array(z.object({ id: z.uuid(), width: z.number(), url: z.string() })),
});

export function galleryPhotoId(source?: string) {
  return /^\/api\/media\/([0-9a-f-]{36})\/(?:\?[^#]*)?$/i.exec(
    source || "",
  )?.[1];
}

export function galleryPhotoWidth(width: number, fullDetail: boolean) {
  return preparedWidth(
    width,
    displayPhotoDensity(PixelRatio.get(), fullDetail),
  );
}

async function resolveGallery(
  owner: string,
  ids: string[],
  size: number,
  fullSize: number,
  signal: AbortSignal,
) {
  // The moving gallery window and the cover warm-up both fit one API request.
  const requestedAt = Date.now();
  const reply = await api.get(
    "/api/v1/gallery-media/?ids=" +
      encodeURIComponent(ids.join(",")) +
      "&width=" +
      size +
      (fullSize === size ? "" : "&full_width=" + fullSize),
    response,
    { auth: "required", owner, signal },
  );
  const locations: Record<number, Record<string, string>> = {};
  let signedAt: number | undefined;
  for (const { id, width, url } of reply.data) {
    if ((width !== size && width !== fullSize) || !ids.includes(id)) continue;
    const location = protectedImageLocation(url, config.supabaseUrl);
    if (!location) continue;
    if (!isPublicDestinationFile(location, config.supabaseUrl))
      signedAt = requestedAt;
    (locations[width] ??= {})[id] = location;
  }
  return { locations, signedAt };
}

export function memberCovers(places: readonly PlaceSummary[], index: number) {
  return coverWindow(places, index).flatMap((place) =>
    mediaPhotos(place).slice(0, 1),
  );
}

function galleryKey(
  owner: string | undefined,
  ids: string[],
  size: number,
  fullSize: number,
) {
  return ["account", owner, "private-media", "gallery", ids, size, fullSize];
}

export async function prepareMemberCovers(
  client: QueryClient,
  owner: string,
  places: PlaceSummary[],
  width: number,
  active: () => boolean,
) {
  if (!active()) return;
  const ids = [
    ...new Set(
      memberCovers(places, 0).flatMap(
        ({ source }) => galleryPhotoId(source) ?? [],
      ),
    ),
  ];
  if (!ids.length) return;
  const size = galleryPhotoWidth(width, false);
  const key = galleryKey(owner, ids, size, size);
  const { locations } = await client.fetchQuery({
    queryKey: key,
    staleTime: 20_000,
    gcTime: 25_000,
    retry: false,
    queryFn: ({ signal }) => resolveGallery(owner, ids, size, size, signal),
  });
  const updatedAt = client.getQueryState(key)?.dataUpdatedAt;
  if (!active() || !updatedAt || Date.now() - updatedAt >= 20_000) return;
  for (const id of ids.slice(0, 3)) {
    const url = locations[size]?.[id];
    // A memory-only prefetch uses a different decode size on Android. The
    // card would fetch the same signed object again at its actual dimensions.
    if (!url || !isPublicDestinationFile(url, config.supabaseUrl)) continue;
    if (await Image.getCachePathAsync(url).catch(() => null)) continue;
    if (
      !active() ||
      !client.getQueryState(key) ||
      Date.now() - updatedAt >= 20_000
    )
      return;
    await Image.prefetch(url, { cachePolicy: "disk" }).catch(() => {});
  }
}

export function useGalleryMedia(
  photos: readonly { source: string }[],
  width: number,
  fullDetail: boolean,
  enabled: boolean,
  fullscreenWidth?: number,
  current = 0,
  visible = true,
) {
  const { verifiedOwner: owner } = useAccount();
  const ids =
    enabled && owner
      ? [
          ...new Set(
            galleryWindow(photos, current).flatMap(
              ({ source }) => galleryPhotoId(source) ?? [],
            ),
          ),
        ]
      : [];
  const size = galleryPhotoWidth(width, fullDetail);
  const fullSize = fullscreenWidth
    ? galleryPhotoWidth(fullscreenWidth, true)
    : size;
  const eligible = Boolean(
    enabled && owner && ids.length && Platform.OS !== "web",
  );
  const query = useQuery<Awaited<ReturnType<typeof resolveGallery>>>({
    queryKey: galleryKey(owner, ids, size, fullSize),
    enabled: eligible,
    retry: (count, error) =>
      count < 1 && (!(error instanceof ApiError) || error.status >= 500),
    staleTime: ({ state }) =>
      galleryFreshTime(state.data?.signedAt, state.dataUpdatedAt),
    gcTime: 25_000,
    queryFn: ({ signal }) =>
      resolveGallery(owner!, ids, size, fullSize, signal),
  });
  // A window can stay mounted for minutes with no query-key change. Recheck
  // the lease on access, including when the user swipes within the same batch.
  // No repeating timers or background refreshes for inactive lists.
  const signedAt = query.data?.signedAt;
  const expired = eligible && signedAt !== undefined && query.isStale;
  const { refetch, isError } = query;
  useEffect(() => {
    if (
      eligible &&
      visible &&
      !isError &&
      signedAt !== undefined &&
      galleryFreshTime(signedAt, Date.now()) === 0
    )
      void refetch({ cancelRefetch: false });
  }, [eligible, visible, isError, signedAt, refetch, current]);
  const locations = eligible && !expired ? query.data?.locations : undefined;
  return {
    pending:
      eligible &&
      (query.isPending || (expired && (!isError || query.isFetching))),
    locations: locations?.[size],
    fullscreen: locations?.[fullSize],
  };
}

export function usePublicGalleryPreload(
  photos: readonly { source: string }[],
  width: number,
  enabled: boolean,
  fullDetail = false,
  current = 0,
) {
  const urls = enabled
    ? [
        ...new Set(
          photos.slice(current + 1, current + 3).flatMap(({ source }) => {
            const url = publicImageUrl(
              source,
              config.apiBaseUrl,
              width,
              displayPhotoDensity(PixelRatio.get(), fullDetail),
            );
            return url && !new URL(url).pathname.startsWith("/api/previews/")
              ? [url]
              : [];
          }),
        ),
      ].join("\n")
    : "";
  const prepare = useCallback(
    async (active: () => boolean) => {
      await Promise.all(
        urls.split("\n").map((url) => preparePublicPhoto(url, active)),
      );
    },
    [urls],
  );
  useOnlineTask(Boolean(urls), prepare);
}
