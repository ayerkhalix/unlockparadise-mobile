import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import type { CollectionEntry } from "@/lib/api/collections";
import { TripPhoto } from "@/features/trips/trip-photo";
import { PublicPhoto } from "@/components/public-photo";
import { EditorialTitle } from "@/components/editorial-title";
import { PhotoShade } from "@/components/photo-shade";
import { brand, radius, spacing, useAppTheme } from "@/theme";

export function ProfileCollection({
  item,
  width,
  publicPhoto,
  onOpen,
}: {
  item: CollectionEntry;
  width: number;
  publicPhoto?: boolean;
  onOpen?: () => void;
}) {
  const { typography } = useAppTheme();
  if (!item.place) return null;
  const place = item.place;
  const photoHeight = Math.round(
    Math.min(150, Math.max(96, width / 2.8)) * 1.2,
  );
  return (
    <View style={{ width, borderRadius: radius.card, overflow: "hidden" }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${place.title}`}
        onPress={
          onOpen ??
          (() =>
            router.push({
              pathname: "/place/[id]",
              params: { id: item.place_id },
            }))
        }
        style={({ pressed }) => ({
          minHeight: photoHeight,
          justifyContent: "flex-end",
          opacity: pressed ? 0.84 : 1,
          backgroundColor: brand.photoInk,
        })}
      >
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            overflow: "hidden",
            justifyContent: "center",
          }}
        >
          {place.image &&
            (publicPhoto ? (
              <PublicPhoto
                source={place.image}
                width={width}
                aspectRatio={width / photoHeight}
                label={place.title}
                fallbackIcon="photos"
              />
            ) : (
              <TripPhoto
                source={place.image}
                size={width}
                aspectRatio={width / photoHeight}
                label={place.title}
                fallbackIcon="photos"
              />
            ))}
          <PhotoShade caption />
        </View>
        <View
          style={{
            justifyContent: "flex-end",
            padding: spacing.md,
            gap: 2,
          }}
        >
          <EditorialTitle
            size="item"
            color={brand.photoPanel}
            style={captionShadow}
          >
            {place.title}
          </EditorialTitle>
          {!!place.area && (
            <Text
              style={{
                ...typography.caption,
                color: brand.photoPanel,
                ...captionShadow,
              }}
            >
              {place.area}
            </Text>
          )}
        </View>
      </Pressable>
    </View>
  );
}

const captionShadow = {
  textShadowColor: "#081a27",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 4,
};
