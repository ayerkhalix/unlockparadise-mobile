import { useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { RoundAction } from "@/components/round-action";
import { StatusPanel } from "@/components/status-panel";
import { mediaPhotos, publicPhotos } from "@/lib/api/places";
import { useAccount } from "@/lib/query/provider";
import { spacing } from "@/theme";
import { GalleryViewer, galleryBackdrop } from "./gallery-viewer";
import { usePlaceDetail, usePlaceSummary } from "./queries";

export function GalleryScreen() {
  const params = useLocalSearchParams<{ id: string; photo?: string }>();
  const id =
    typeof params.id === "string" && /^[a-zA-Z0-9-]{1,120}$/.test(params.id)
      ? params.id
      : "";
  const { verifiedOwner, premium } = useAccount();
  const summaryQuery = usePlaceSummary(id);
  const summary = summaryQuery.data;
  const detail = usePlaceDetail(id, Boolean(summary?.vip_content));
  const guide =
    verifiedOwner && !detail.isError ? detail.data?.data : undefined;
  const protectedMedia = Boolean(guide && (!guide.vip_content || premium));
  const place = protectedMedia
    ? guide
    : summary?.vip_content === false
      ? summary
      : undefined;
  const photos =
    guide?.display?.visible.gallery === false
      ? []
      : guide && protectedMedia
        ? mediaPhotos(guide)
        : place
          ? publicPhotos(place)
          : [];
  const loading = detail.isFetching || summaryQuery.isFetching;
  const [page, setPage] = useState(() =>
    typeof params.photo === "string" && /^\d{1,4}$/.test(params.photo)
      ? Number(params.photo)
      : 0,
  );
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const index = Math.min(page, Math.max(0, photos.length - 1));
  const close = () =>
    router.canGoBack()
      ? router.back()
      : router.replace(id ? { pathname: "/place/[id]", params: { id } } : "/");
  return (
    <View style={{ flex: 1, backgroundColor: galleryBackdrop }}>
      <StatusBar style="light" />
      {photos.length ? (
        <GalleryViewer
          key={`${protectedMedia ? verifiedOwner : "public"}-${width}-${height}`}
          photos={photos}
          title={place?.title ?? "Destination"}
          index={index}
          onPage={setPage}
          protectedMedia={protectedMedia || summaryQuery.memberMedia}
          fromNonPremiumGuide={place?.vip_content === false}
          onClose={close}
        />
      ) : (
        <View
          style={{
            flex: 1,
            paddingTop: insets.top + spacing.sm,
            justifyContent: "center",
          }}
        >
          <RoundAction
            icon="close"
            label="Close photos"
            color="#ffffff"
            style={{
              position: "absolute",
              top: insets.top + spacing.sm,
              left: insets.left + spacing.md,
            }}
            onPress={close}
          />
          <StatusPanel
            title={loading ? "Loading photos…" : "Photos unavailable"}
            loading={loading}
            onRetry={
              summaryQuery.isError
                ? () => void summaryQuery.refetch()
                : detail.isError
                  ? () => void detail.refetch()
                  : undefined
            }
          />
        </View>
      )}
    </View>
  );
}
