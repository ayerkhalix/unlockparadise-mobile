import { useEffect } from "react";
import { Image } from "expo-image";
import { useQuery } from "@tanstack/react-query";
import { PixelRatio, Platform } from "react-native";
import { z } from "zod";
import { config } from "@/lib/api/config";
import { ApiError } from "@/lib/api/client";
import { protectedImageLocation } from "@/lib/media/protected-image";
import {
  displayPhotoDensity,
  preparedWidth,
  publicImageUrl,
} from "@/lib/media/public-image";
import { api, useAccount } from "@/lib/query/provider";

const response = z.object({
  data: z.array(z.object({ id: z.uuid(), width: z.number(), url: z.string() })),
});
const pendingPublicPhotos = new Set<string>();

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

export function useGalleryMedia(
  photos: readonly { source: string }[],
  width: number,
  fullDetail: boolean,
  enabled: boolean,
  fullscreenWidth?: number,
) {
  const { verifiedOwner: owner } = useAccount();
  const ids = [
    ...new Set(photos.flatMap(({ source }) => galleryPhotoId(source) ?? [])),
  ];
  const size = galleryPhotoWidth(width, fullDetail);
  const fullSize = fullscreenWidth
    ? galleryPhotoWidth(fullscreenWidth, true)
    : size;
  const eligible = Boolean(
    enabled && owner && ids.length && Platform.OS !== "web",
  );
  const query = useQuery({
    queryKey: [
      "account",
      owner,
      "private-media",
      "gallery",
      ids,
      size,
      fullSize,
    ],
    enabled: eligible,
    retry: (count, error) =>
      count < 1 && (!(error instanceof ApiError) || error.status >= 500),
    staleTime: 20_000,
    gcTime: 25_000,
    queryFn: async ({ signal }) => {
      const batches = Array.from(
        { length: Math.ceil(ids.length / 24) },
        (_, index) => ids.slice(index * 24, (index + 1) * 24).join(","),
      );
      const replies = await Promise.allSettled(
        batches.map((batch) =>
          api.get(
            "/api/v1/gallery-media/?ids=" +
              encodeURIComponent(batch) +
              "&width=" +
              size +
              (fullSize === size ? "" : "&full_width=" + fullSize),
            response,
            { auth: "required", owner: owner!, signal },
          ),
        ),
      );
      const locations: Record<number, Record<string, string>> = {};
      if (replies.every((reply) => reply.status === "rejected"))
        throw replies.find((reply) => reply.status === "rejected")?.reason;
      for (const reply of replies) {
        if (reply.status !== "fulfilled") continue;
        for (const { id, width, url } of reply.value.data) {
          if ((width !== size && width !== fullSize) || !ids.includes(id))
            continue;
          const location = protectedImageLocation(url, config.supabaseUrl);
          if (location) (locations[width] ??= {})[id] = location;
        }
      }
      return locations;
    },
  });
  return {
    pending: eligible && query.isPending,
    locations: eligible ? query.data?.[size] : undefined,
    fullscreen: eligible ? query.data?.[fullSize] : undefined,
  };
}

export function usePublicGalleryPreload(
  photos: readonly { source: string }[],
  width: number,
  enabled: boolean,
  fullDetail = false,
) {
  const urls = enabled
    ? [
        ...new Set(
          photos.flatMap(({ source }) => {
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
  useEffect(() => {
    if (!urls) return;
    const batch = urls
      .split("\n")
      .filter((url) => !pendingPublicPhotos.has(url));
    if (!batch.length) return;
    batch.forEach((url) => pendingPublicPhotos.add(url));
    void Image.prefetch(batch, { cachePolicy: "disk" })
      .catch(() => {})
      .finally(() => batch.forEach((url) => pendingPublicPhotos.delete(url)));
  }, [urls]);
}
