import { useState } from "react";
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
import { preparedWidth, publicImageUrl } from "@/lib/media/public-image";
import { protectedImageLocation } from "@/lib/media/protected-image";
import { api, useAccount } from "@/lib/query/provider";
import { useQuery } from "@tanstack/react-query";
import { spacing, useAppTheme } from "@/theme";

type PhotoProps = {
  source?: string;
  label: string;
  width: number;
  aspectRatio?: number;
  sourceAspectRatio?: number;
  x?: number;
  y?: number;
  fit?: "cover" | "contain";
  style?: StyleProp<ViewStyle>;
  onDisplay?: () => void;
  onImageSize?: (size: { width: number; height: number }) => void;
  fallbackColor?: string;
};

export function PublicPhoto({
  source,
  width,
  aspectRatio = 4 / 3,
  sourceAspectRatio,
  fit = "cover",
  ...props
}: PhotoProps) {
  const uri = source
    ? publicImageUrl(
        source,
        config.apiBaseUrl,
        fit === "cover" && sourceAspectRatio
          ? Math.max(width, (width / aspectRatio) * sourceAspectRatio)
          : width,
        PixelRatio.get(),
      )
    : null;
  return (
    <PhotoFrame
      {...props}
      uri={uri}
      aspectRatio={aspectRatio}
      fit={fit}
      cachePolicy={
        source?.startsWith("/api/previews/") ? "memory" : "memory-disk"
      }
    />
  );
}

export function ProtectedPhoto({
  source,
  width,
  fromNonPremiumGuide = false,
  ...props
}: PhotoProps & { fromNonPremiumGuide?: boolean }) {
  const { verifiedOwner: owner, premium } = useAccount();
  const eligible = Boolean(owner && (premium || fromNonPremiumGuide));
  const id = /^\/api\/media\/([0-9a-f-]{36})\/$/i.exec(source || "")?.[1];
  const size = preparedWidth(width, PixelRatio.get());
  const query = useQuery({
    queryKey: ["account", owner, "private-media", id, size],
    enabled: eligible && Boolean(id) && Platform.OS !== "web",
    queryFn: async ({ signal }) => {
      if (!owner || !id) return null;
      return protectedImageLocation(
        await api.getMediaLocation(id, size, owner, signal),
        config.supabaseUrl,
      );
    },
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  return (
    <PhotoFrame
      {...props}
      uri={eligible && !query.isError ? (query.data ?? null) : null}
      cachePolicy="none"
      loading={query.isFetching}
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
  style,
  onDisplay,
  onImageSize,
  fallbackColor,
}: Omit<PhotoProps, "source" | "width" | "sourceAspectRatio"> & {
  uri: string | null;
  cachePolicy: "none" | "memory" | "memory-disk";
  loading?: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <View
      style={[
        {
          width: "100%",
          aspectRatio,
          backgroundColor: colors.raised,
          overflow: "hidden",
          justifyContent: "center",
          alignItems: "center",
        },
        style,
      ]}
    >
      {!uri || failed === uri ? (
        <Text
          style={{
            ...typography.caption,
            color: fallbackColor ?? colors.muted,
            padding: spacing.md,
          }}
        >
          {loading ? "Loading photo…" : "Photo unavailable"}
        </Text>
      ) : (
        <Image
          source={{ uri }}
          style={{ width: "100%", height: "100%" }}
          accessibilityLabel={label}
          contentFit={fit}
          contentPosition={{ left: `${x}%`, top: `${y}%` }}
          recyclingKey={uri}
          cachePolicy={cachePolicy}
          onError={() => setFailed(uri)}
          onDisplay={onDisplay}
          onLoad={onImageSize ? ({ source }) => onImageSize(source) : undefined}
        />
      )}
    </View>
  );
}
