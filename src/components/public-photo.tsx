import { useEffect, useMemo, useState } from "react";
import { Image, type ImageRef } from "expo-image";
import {
  PixelRatio,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { config } from "@/lib/api/config";
import { createCardPreviews } from "@/lib/media/card-preview";
import {
  displayPhotoDensity,
  photoRequestWidth,
  preparedWidth,
  publicImageUrl,
} from "@/lib/media/public-image";
import {
  isPublicDestinationFile,
  protectedImageLocation,
  signedPhotoCacheKey,
} from "@/lib/media/protected-image";
import { api, useAccount } from "@/lib/query/provider";
import { focusManager, onlineManager, useQuery } from "@tanstack/react-query";
import { brand, loadingMotion, spacing, useAppTheme } from "@/theme";
import { useReducedLoadingMotion } from "@/lib/loading-motion";
import { Icon, type IconName } from "./icon";
import { ParadiseCompass } from "./paradise-compass";

export type PhotoPriority = "low" | "normal" | "high";

const cardPreviews = createCardPreviews();

// Never fetch a second size just to fill the gap before the large image.
// This lookup only hits Expo's existing cache, even on a cold deep link.
function CardPreview({
  frame,
  fit,
  x,
  y,
}: {
  frame: string;
  fit: "cover" | "contain";
  x: number;
  y: number;
}) {
  const [photo, setPhoto] = useState<ImageRef | null>(null);
  useEffect(() => {
    const key = cardPreviews.key(frame);
    if (!key || Platform.OS === "web") return;
    let active = true;
    void Image.readFromCacheAsync(key)
      .then((ref) => {
        if (active && ref) setPhoto(ref);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [frame]);
  return photo ? (
    <Image
      accessible={false}
      source={photo}
      style={StyleSheet.absoluteFill}
      contentFit={fit}
      contentPosition={{ left: `${x}%`, top: `${y}%` }}
      cachePolicy="none"
      transition={0}
    />
  ) : null;
}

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
  sharePreview?: boolean;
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
  const [originalFor, setOriginalFor] = useState<string>();
  const usingOriginal = original || (!!source && originalFor === source);
  const uri = source
    ? publicImageUrl(
        source,
        config.apiBaseUrl,
        photoRequestWidth(width, aspectRatio, sourceAspectRatio, fit),
        displayPhotoDensity(PixelRatio.get(), fullDetail),
        usingOriginal,
      )
    : null;
  return (
    <PhotoFrame
      {...props}
      uri={uri}
      aspectRatio={aspectRatio}
      fit={fit}
      fullDetail={fullDetail}
      frameKey={source}
      onSourceError={
        source && !usingOriginal ? () => setOriginalFor(source) : undefined
      }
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
  const [recovery, setRecovery] = useState<{ source?: string; step: number }>();
  const step = recovery?.source === source ? (recovery?.step ?? 0) : 0;
  const prepared = step === 0 ? preparedLocation : undefined;
  const id = /^\/api\/media\/([0-9a-f-]{36})\/(?:\?[^#]*)?$/i.exec(
    source || "",
  )?.[1];
  const size = preparedWidth(
    photoRequestWidth(width, aspectRatio, sourceAspectRatio, fit),
    displayPhotoDensity(PixelRatio.get(), fullDetail),
  );
  const query = useQuery({
    queryKey: ["account", owner, "private-media", id, size, step],
    enabled:
      eligible &&
      Boolean(id) &&
      Platform.OS !== "web" &&
      (!preparing || step > 0) &&
      !prepared,
    queryFn: async ({ signal }) => {
      if (!owner || !id) return null;
      const location = protectedImageLocation(
        await api.getMediaLocation(
          id,
          step === 2 ? undefined : size,
          owner,
          signal,
        ),
        config.supabaseUrl,
      );
      // A missing private redirect is not a successful cache entry. Let
      // React Query retry it and recover automatically after reconnection.
      if (!location && !fromNonPremiumGuide)
        throw new Error("No signed photo location returned.");
      return location;
    },
    // The server signs these URLs for 60 seconds. Reuse briefly inside the
    // existing account scope (cleared on sign-out or entitlement loss).
    staleTime: 20_000,
    gcTime: 25_000,
  });
  // An older public upload can redirect to the site's legacy media host.
  const publicFallback =
    fromNonPremiumGuide && source && !query.isPending
      ? publicImageUrl(
          source,
          config.apiBaseUrl,
          width,
          PixelRatio.get(),
          step === 2,
        )
      : null;
  const uri = eligible
    ? (prepared ?? query.data ?? publicFallback ?? null)
    : null;
  return (
    <PhotoFrame
      {...props}
      uri={uri}
      cachePolicy={
        uri && isPublicDestinationFile(uri, config.supabaseUrl)
          ? "memory-disk"
          : "memory"
      }
      aspectRatio={aspectRatio}
      fit={fit}
      fullDetail={fullDetail}
      frameKey={eligible && owner && id ? owner + ":" + id : undefined}
      loading={
        eligible &&
        (query.isFetching ||
          (!prepared && !!id && query.isPending) ||
          (preparing && !step))
      }
      onSourceError={
        step < 2 ? () => setRecovery({ source, step: step + 1 }) : undefined
      }
      onRetry={
        eligible && id
          ? () => {
              if (step === 0 && prepared) setRecovery({ source, step: 1 });
              else void query.refetch();
            }
          : undefined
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
  sharePreview,
  onSourceError,
  onRetry,
  frameKey = uri,
}: Omit<PhotoProps, "source" | "width" | "sourceAspectRatio"> & {
  uri: string | null;
  cachePolicy: "none" | "memory" | "memory-disk";
  loading?: boolean;
  onSourceError?: () => void;
  onRetry?: () => void;
  frameKey?: string | null;
}) {
  const { colors, typography } = useAppTheme();
  const reduced = useReducedLoadingMotion();
  const [failure, setFailure] = useState<{
    uri: string;
    count: number;
    hidden: boolean;
  }>();
  const failed = failure?.uri === uri && failure.hidden;
  const retrying = Boolean(failed && failure && failure.count <= 2);
  const [displayed, setDisplayed] = useState<{
    key: string | null;
    uri: string;
    cacheKey?: string;
  }>();
  useEffect(() => {
    if (
      sharePreview &&
      displayed?.key &&
      displayed.key === frameKey &&
      displayed.cacheKey
    )
      return cardPreviews.show(displayed.key, displayed.cacheKey);
  }, [sharePreview, displayed, frameKey]);
  // A refreshed location may arrive after the last photo was painted.
  // Retain it only inside this exact account and media frame.
  const lastPhoto =
    frameKey && displayed?.key === frameKey ? displayed.uri : undefined;
  const activeUri =
    uri && !failed
      ? uri
      : (loading || uri || onRetry) && lastPhoto !== uri
        ? lastPhoto
        : undefined;
  const imageSource = useMemo(() => {
    if (!activeUri) return undefined;
    const cacheKey =
      cachePolicy === "memory" && frameKey
        ? signedPhotoCacheKey(activeUri, frameKey, config.supabaseUrl)
        : undefined;
    return { uri: activeUri, cacheKey };
  }, [activeUri, cachePolicy, frameKey]);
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
  const pending = !lastPhoto && (loading || retrying || (uri && !failed));
  const heroPending = placeholder === "hero" && priority === "high" && pending;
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
      {pending && fullDetail && frameKey && (
        <CardPreview key={frameKey} frame={frameKey} fit={fit} x={x} y={y} />
      )}
      {!activeUri && (loading || retrying) ? (
        <View
          accessible
          accessibilityLabel="Loading photo"
          accessibilityState={{ busy: true }}
          style={{ width: "100%", height: "100%" }}
        />
      ) : !activeUri ? (
        !fallbackIcon && label && (onRetry || failed) ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry photo"
            onPress={(event) => {
              event.stopPropagation();
              setFailure(undefined);
              onRetry?.();
            }}
            style={{ padding: spacing.md, alignItems: "center" }}
          >
            <Icon
              name="photos"
              color={fallbackColor ?? colors.muted}
              size={26}
            />
            <Text
              style={{
                ...typography.captionStrong,
                color: fallbackColor ?? colors.muted,
              }}
            >
              Retry photo
            </Text>
          </Pressable>
        ) : (
          <Icon
            name={fallbackIcon ?? "photos"}
            color={fallbackColor ?? colors.muted}
            size={fallbackIcon ? 18 : 40}
          />
        )
      ) : (
        <Image
          source={imageSource}
          style={{ width: "100%", height: "100%" }}
          accessibilityLabel={label}
          contentFit={fit}
          contentPosition={{ left: `${x}%`, top: `${y}%` }}
          recyclingKey={frameKey ?? undefined}
          priority={priority}
          allowDownscaling={!fullDetail}
          transition={
            reduced || priority === "low" || lastPhoto
              ? 0
              : loadingMotion.contentFade
          }
          cachePolicy={cachePolicy}
          onError={() => {
            if (!uri || uri !== activeUri || failed) return;
            setFailure((previous) => ({
              uri,
              count: previous?.uri === uri ? previous.count + 1 : 1,
              hidden: true,
            }));
            onSourceError?.();
          }}
          onDisplay={() => {
            setDisplayed((current) =>
              current?.key === frameKey && current?.uri === activeUri
                ? current
                : {
                    key: frameKey,
                    uri: activeUri,
                    cacheKey:
                      imageSource?.cacheKey ??
                      (cachePolicy === "memory-disk" ? activeUri : undefined),
                  },
            );
            onDisplay?.();
          }}
          onLoad={onImageSize ? ({ source }) => onImageSize(source) : undefined}
        />
      )}
    </View>
  );
}
