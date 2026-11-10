import { useState } from "react";
import { Image } from "expo-image";
import {
  PixelRatio,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { config } from "@/lib/api/config";
import { publicImageUrl } from "@/lib/media/public-image";
import { spacing, typography, useAppTheme } from "@/theme";

export function PublicPhoto({
  source,
  label,
  width,
  aspectRatio = 4 / 3,
  sourceAspectRatio,
  x = 50,
  y = 50,
  fit = "cover",
  style,
}: {
  source?: string;
  label: string;
  width: number;
  aspectRatio?: number;
  sourceAspectRatio?: number;
  x?: number;
  y?: number;
  fit?: "cover" | "contain";
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useAppTheme();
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
            color: colors.muted,
            padding: spacing.md,
          }}
        >
          Photo unavailable
        </Text>
      ) : (
        <Image
          source={{ uri }}
          style={{ width: "100%", height: "100%" }}
          accessibilityLabel={label}
          contentFit={fit}
          contentPosition={{ left: `${x}%`, top: `${y}%` }}
          recyclingKey={uri}
          cachePolicy={
            source?.startsWith("/api/previews/") ? "memory" : "memory-disk"
          }
          onError={() => setFailed(uri)}
        />
      )}
    </View>
  );
}
