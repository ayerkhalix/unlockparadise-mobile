import { useState } from "react";
import { Image } from "expo-image";
import { View } from "react-native";
import { Icon } from "@/components/icon";
import { config } from "@/lib/api/config";
import { useAppTheme, radius } from "@/theme";
import { useProfilePhoto } from "./profile-queries";

export function ProfileAvatar({
  size = 72,
  preview,
}: {
  size?: number;
  preview?: string;
}) {
  const { colors } = useAppTheme();
  const photo = useProfilePhoto();
  const [failed, setFailed] = useState<string>();
  const id = photo.isError ? undefined : photo.data?.media_id;
  const uri =
    preview ||
    (id ? new URL(`/api/avatars/${id}/`, config.apiBaseUrl).href : undefined);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.pill,
        overflow: "hidden",
        backgroundColor: colors.raised,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {uri && failed !== uri ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size }}
          contentFit="cover"
          cachePolicy="none"
          accessibilityLabel="Profile photo"
          onError={() => setFailed(uri)}
        />
      ) : (
        <Icon
          name="person"
          size={Math.round(size * 0.5)}
          color={colors.accent}
        />
      )}
    </View>
  );
}
