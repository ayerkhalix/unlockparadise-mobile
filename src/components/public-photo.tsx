import { useEffect, useState } from "react";
import { Image } from "expo-image";
import {
  PixelRatio,
  Platform,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { config } from "@/lib/api/config";
import {
  displayPhotoDensity,
  photoRequestWidth,
  preparedWidth,
  publicImageUrl,
} from "@/lib/media/public-image";
import { protectedImageLocation } from "@/lib/media/protected-image";
import { api, useAccount } from "@/lib/query/provider";
import { focusManager, onlineManager, useQuery } from "@tanstack/react-query";
import { brand, loadingMotion, spacing, useAppTheme } from "@/theme";
import { useReducedLoadingMotion } from "@/lib/loading-motion";
import { Icon, type IconName } from "./icon";
import { ParadiseCompass } from "./paradise-compass";

export type PhotoPriority = "low" | "normal" | "high";

type PhotoProps = {
  source?: string;
  label: string;
  width: number;
  aspectRatio?: number;
  sourceAspectRatio?: number;
  x?: number;
  y?: number;
  fit?: "cover" | "contain";
  priority?: PhotoPriority;
  fullDetail?: boolean;
  style?: StyleProp<ViewStyle>;
  onDisplay?: () => void;
  onImageSize?: (size: { width: number; height: number }) => void;
  placeholder?: "hero";
  fallbackColor?: string;
  fallbackIcon?: IconName;
};

export function PublicPhoto({
  source,
  width,
  aspectRatio = 4 / 3,
  sourceAspectRatio,
  fit = "cover",
  fullDetail = false,
  original = false,
  ...props
}: PhotoProps & { original?: boolean }) {
  const uri = source
    ? publicImageUrl(
        source,
        config.apiBaseUrl,
        photoRequestWidth(width, aspectRatio, sourceAspectRatio, fit),
        displayPhotoDensity(PixelRatio.get(), fullDetail),
        original,
      )
    : null;
  return (
    <PhotoFrame
      {...props}
      uri={uri}
      aspectRatio={aspectRatio}
      fit={fit}
      fullDetail={fullDetail}
      cachePolicy={
        uri && new URL(uri).pathname.startsWith("/api/previews/")
          ? "memory"
          : "memory-disk"
      }
    />
  );
}

export function ProtectedPhoto({
  source,
  width,
  fromNonPremiumGuide = false,
  fullDetail = false,
  aspectRatio = 4 / 3,
  sourceAspectRatio,
  fit = "cover",
  preparedLocation,
  preparing = false,
  ...props
}: PhotoProps & {
  fromNonPremiumGuide?: boolean;
  preparedLocation?: string;
  preparing?: boolean;
}) {
  const { verifiedOwner: owner, premium } = useAccount();
  const eligible = Boolean(owner && (premium || fromNonPremiumGuide));
  const [unavailableLocation, setUnavailableLocation] = useState<string>();
  const prepared =
    preparedLocation !== unavailableLocation ? preparedLocation : undefined;
  const id = /^\/api\/media\/([0-9a-f-]{36})\/(?:\?[^#]*)?$/i.exec(
    source || "",
  )?.[1];
  const size = preparedWidth(
    photoRequestWidth(width, aspectRatio, sourceAspectRatio, fit),
    displayPhotoDensity(PixelRatio.get(), fullDetail),
  );
  const query = useQuery({
    queryKey: ["account", owner, "private-media", id, size],
    enabled:
      eligible &&
      Boolean(id) &&
      Platform.OS !== "web" &&
      !preparing &&
      !prepared,
    queryFn: async ({ signal }) => {
      if (!owner || !id) return null;
      return protectedImageLocation(
        await api.getMediaLocation(id, size, owner, signal),
        config.supabaseUrl,
      );
    },
    // The server signs these URLs for 60 seconds. Reuse briefly inside the
    // existing account scope (cleared on sign-out or entitlement loss).
    staleTime: 20_000,
    gcTime: 25_000,
    retry: false,
  });
  return (
    <PhotoFrame
      {...props}
      uri={
        eligible
          ? (prepared ?? (!query.isError ? query.data : null) ?? null)
          : null
      }
      cachePolicy="none"
      aspectRatio={aspectRatio}
      fit={fit}
      fullDetail={fullDetail}
      loading={query.isFetching || preparing}
      onSourceError={
        prepared ? () => setUnavailableLocation(prepared) : undefined
      }
    />
  );
}

function PhotoFrame({
  uri,
  cachePolicy,
  loading = false,
  label,
  aspectRatio = 4 / 3,
  x = 50,
  y = 50,
  fit = "cover",
  priority = "normal",
  fullDetail = false,
  style,
  onDisplay,
  onImageSize,
  fallbackColor,
  fallbackIcon,
  placeholder,
  onSourceError,
}: Omit<PhotoProps, "source" | "width" | "sourceAspectRatio"> & {
  uri: string | null;
  cachePolicy: "none" | "memory" | "memory-disk";
  loading?: boolean;
  onSourceError?: () => void;
}) {
  const { colors, typography } = useAppTheme();
  const reduced = useReducedLoadingMotion();
  const [failure, setFailure] = useState<{
    uri: string;
    count: number;
    hidden: boolean;
  }>();
  const failed = failure?.uri === uri && failure.hidden;
  const [displayed, setDisplayed] = useState<string | null>(null);
  useEffect(() => {
    if (!failure?.hidden || failure.uri !== uri) return;
    const { count } = failure;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function schedule(recovering: boolean) {
      clearTimeout(timer);
      if (!onlineManager.isOnline() || !focusManager.isFocused()) return;
      if (!recovering && count > 2) return;
      timer = setTimeout(
        () =>
          setFailure((current) =>
            current && current === failure
              ? {
                  ...current,
                  hidden: false,
                  count: recovering ? 0 : current.count,
                }
              : current,
          ),
        recovering ? 200 : count * 1200,
      );
    }
    schedule(false);
    const online = onlineManager.subscribe(() => schedule(true));
    const focused = focusManager.subscribe(() => schedule(true));
    return () => {
      clearTimeout(timer);
      online();
      focused();
    };
  }, [failure, uri]);
  const heroPending =
    placeholder === "hero" &&
    priority === "high" &&
    (loading || (uri && !failed && uri !== displayed));
  return (
    <View
      style={[
        {
          width: "100%",
          aspectRatio,
          backgroundColor:
            placeholder === "hero" ? brand.mapWater : colors.raised,
          overflow: "hidden",
          justifyContent: "center",
          alignItems: "center",
        },
        style,
      ]}
    >
      {heroPending && (
        <View
          pointerEvents="none"
          accessible
          accessibilityLabel="Loading photo"
          accessibilityState={{ busy: true }}
          style={{ position: "absolute", top: "40%", alignSelf: "center" }}
        >
          <ParadiseCompass size="medium" color={brand.photoPanel} />
        </View>
      )}
      {!uri && loading ? (
        <View
          accessible
          accessibilityLabel="Loading photo"
          accessibilityState={{ busy: true }}
          style={{ width: "100%", height: "100%" }}
        />
      ) : !uri || failed ? (
        fallbackIcon ? (
          <Icon
            name={fallbackIcon}
            color={fallbackColor ?? colors.muted}
            size={18}
          />
        ) : (
          <Text
            style={{
              ...typography.caption,
              color:
                fallbackColor ??
                (placeholder === "hero" ? brand.photoPanel : colors.muted),
              padding: spacing.md,
            }}
          >
            Photo unavailable
          </Text>
        )
      ) : (
        <Image
          source={{ uri }}
          style={{ width: "100%", height: "100%" }}
          accessibilityLabel={label}
          contentFit={fit}
          contentPosition={{ left: `${x}%`, top: `${y}%` }}
          recyclingKey={uri}
          priority={priority}
          allowDownscaling={!fullDetail}
          transition={reduced ? 0 : loadingMotion.contentFade}
          cachePolicy={cachePolicy}
          onError={() => {
            setFailure((previous) => ({
              uri,
              count: previous?.uri === uri ? previous.count + 1 : 1,
              hidden: true,
            }));
            onSourceError?.();
          }}
          onDisplay={() => {
            if (placeholder === "hero") setDisplayed(uri);
            onDisplay?.();
          }}
          onLoad={onImageSize ? ({ source }) => onImageSize(source) : undefined}
        />
      )}
    </View>
  );
}
