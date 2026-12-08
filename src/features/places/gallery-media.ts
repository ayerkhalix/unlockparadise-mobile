import { useEffect } from "react";
import { Image } from "expo-image";
import { useQuery } from "@tanstack/react-query";
import { PixelRatio, Platform } from "react-native";
import { z } from "zod";
import { config } from "@/lib/api/config";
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
) {
  const { verifiedOwner: owner } = useAccount();
  const ids = [
    ...new Set(photos.flatMap(({ source }) => galleryPhotoId(source) ?? [])),
  ];
  const size = galleryPhotoWidth(width, fullDetail);
  const eligible = Boolean(
    enabled && owner && ids.length && Platform.OS !== "web",
  );
  const query = useQuery({
    queryKey: ["account", owner, "private-media", "gallery", ids, size],
    enabled: eligible,
    retry: false,
    staleTime: 20_000,
    gcTime: 25_000,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      const batches = Array.from(
        { length: Math.ceil(ids.length / 24) },
        (_, index) => ids.slice(index * 24, (index + 1) * 24).join(","),
      );
      const replies = await Promise.all(
        batches.map((batch) =>
          api.get(
            "/api/v1/gallery-media/?ids=" +
              encodeURIComponent(batch) +
              "&width=" +
              size,
            response,
            { auth: "required", owner: owner!, signal },
          ),
        ),
      );
      return Object.fromEntries(
        replies.flatMap(({ data }) =>
          data.flatMap(({ id, width, url }) => {
            const location =
              width === size &&
              ids.includes(id) &&
              protectedImageLocation(url, config.supabaseUrl);
            return location ? [[id, location]] : [];
          }),
        ),
      );
    },
  });
  return {
    pending: eligible && query.isPending,
    locations: eligible ? query.data : undefined,
  };
}

export function usePublicGalleryPreload(
  photos: readonly { source: string }[],
  width: number,
  enabled: boolean,
) {
  // Use the same sharp variant the visible card requests. Prefetch bytes
  // separately from mounting and decoding every slide at once.
  const urls = enabled
    ? [
        ...new Set(
          photos.flatMap(({ source }) => {
            const url = publicImageUrl(
              source,
              config.apiBaseUrl,
              width,
              displayPhotoDensity(PixelRatio.get(), false),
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
    void Image.prefetch(urls.split("\n"), { cachePolicy: "disk" }).catch(
      () => {},
    );
  }, [urls]);
}
