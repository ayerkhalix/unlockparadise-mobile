import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import type { CollectionEntry } from "@/lib/api/collections";
import { TripPhoto } from "@/features/trips/trip-photo";
import { EditorialTitle } from "@/components/editorial-title";
import { PhotoShade } from "@/components/photo-shade";
import { Icon } from "@/components/icon";
import { brand, radius, spacing, useAppTheme } from "@/theme";

export function ProfileCollection({
  item,
  grid = false,
  featured = false,
}: {
  item: CollectionEntry;
  grid?: boolean;
  featured?: boolean;
}) {
  const router = useRouter();
  const { colors, typography } = useAppTheme();
  const { width } = useWindowDimensions();
  if (!item.place) return null;
  const place = item.place;
  const contentWidth = Math.min(width, 720) - 2 * spacing.page;
  const photoWidth = grid ? (contentWidth - spacing.md) / 2 : contentWidth;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${place.title}`}
      onPress={() =>
        router.push({ pathname: "/place/[id]", params: { id: item.place_id } })
      }
      style={({ pressed }) => ({
        flex: grid ? 1 : undefined,
        opacity: pressed ? 0.85 : 1,
        borderRadius: radius.card,
        overflow: "hidden",
        backgroundColor: colors.surface,
        marginBottom: featured ? 0 : spacing.md,
      })}
    >
      <View
        style={{
          aspectRatio: grid ? 1.2 : 1.85,
          backgroundColor: colors.raised,
          overflow: "hidden",
        }}
      >
        {!!place.image && (
          <TripPhoto
            source={place.image}
            size={photoWidth}
            aspectRatio={grid ? 1.2 : 1.85}
            label={place.title}
          />
        )}
        {!grid && (
          <>
            <PhotoShade />
            <View
              style={{
                position: "absolute",
                bottom: spacing.page,
                left: spacing.page,
                right: spacing.page,
                gap: spacing.xs,
              }}
            >
              {featured && (
                <Text style={{ ...typography.label, color: "#ffffff" }}>
                  Featured Place
                </Text>
              )}
              <EditorialTitle color="#ffffff" size="title">
                {place.title}
              </EditorialTitle>
              <Text style={{ ...typography.caption, color: "#ffffff" }}>
                {place.area}
              </Text>
            </View>
          </>
        )}
        <View
          style={{
            position: "absolute",
            top: spacing.md,
            right: spacing.md,
            backgroundColor: brand.photoPanel,
            borderRadius: radius.pill,
            padding: spacing.sm,
          }}
        >
          <Icon
            name={item.visited_at ? "check" : "savedFilled"}
            size={17}
            color={brand.photoInk}
          />
        </View>
      </View>
      {grid && (
        <View style={{ padding: spacing.md, gap: spacing.xs }}>
          <EditorialTitle size="card">{place.title}</EditorialTitle>
          <Text style={{ ...typography.caption, color: colors.muted }}>
            {place.area}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
