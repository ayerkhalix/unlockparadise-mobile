import { Pressable, Text, View } from "react-native";
import { PublicPhoto } from "@/components/public-photo";
import { publicPhotos, type PublicPlace } from "@/lib/api/places";
import { brand, radius, spacing, typography } from "@/theme";

export function PlaceCard({
  place,
  width,
  onPress,
}: {
  place: PublicPlace;
  width: number;
  onPress: () => void;
}) {
  const photo = publicPhotos(place)[0];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${place.title}. ${place.vip_content ? "View Explorer+ preview" : "View destination"}`}
      onPress={onPress}
      style={({ pressed }) => ({
        borderRadius: radius.card,
        borderCurve: "continuous",
        overflow: "hidden",
        backgroundColor: brand.photoPanel,
        opacity: pressed ? 0.82 : 1,
      })}
    >
      <PublicPhoto
        {...photo}
        label={
          place.vip_content ? "Explorer+ destination preview" : place.title
        }
        width={width}
      />
      <View style={{ padding: spacing.page, gap: spacing.sm }}>
        <Text style={{ ...typography.caption, color: brand.photoMuted }}>
          {place.place_categories.map((row) => row.categories.name).join(" · ")}
        </Text>
        <Text style={{ ...typography.section, color: brand.photoInk }}>
          {place.title}
        </Text>
        <Text style={{ ...typography.caption, color: brand.photoMuted }}>
          {place.vip_content
            ? "Preview available · Guide for Explorer+"
            : [
                place.travel_minutes != null
                  ? `${place.travel_minutes} min travel time`
                  : null,
                ...place.accessibility,
              ]
                .filter(Boolean)
                .join(" · ") || "View destination"}
        </Text>
      </View>
    </Pressable>
  );
}
