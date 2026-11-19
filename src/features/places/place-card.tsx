import { Pressable, Text, View } from "react-native";
import type { ReactNode } from "react";
import { PublicPhoto } from "@/components/public-photo";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { publicPhotos, type PlaceSummary } from "@/lib/api/places";
import { brand, radius, spacing, useAppTheme } from "@/theme";

export function PlaceCard({
  place,
  locked,
  width,
  onPress,
  layout = "feature",
  action,
}: {
  place: PlaceSummary;
  locked: boolean;
  width: number;
  onPress: () => void;
  layout?: "feature" | "shelf" | "row";
  action?: ReactNode;
}) {
  const { typography } = useAppTheme();
  const photo = publicPhotos(place)[0];
  const area = place.place_areas[0]?.areas.name;
  const category = place.place_categories[0]?.categories.name;
  const row = layout === "row";
  const compact = layout !== "feature";
  const photoWidth = row ? 76 : width;
  const context =
    (layout === "shelf" && area
      ? area
      : [area, category].filter(Boolean).join(" · ")) ||
    (locked ? "Public preview" : "Palawan");
  return (
    <View style={{ width }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${place.title}. ${locked ? "View Explorer+ preview" : "View destination"}`}
        onPress={onPress}
        style={({ pressed }) => ({
          width,
          flexDirection: row ? "row" : "column",
          alignItems: row ? "center" : "stretch",
          borderRadius: radius.card,
          borderCurve: "continuous",
          overflow: "hidden",
          backgroundColor: brand.photoPanel,
          opacity: pressed ? 0.82 : 1,
        })}
      >
        <View style={row ? { width: photoWidth } : undefined}>
          <PublicPhoto
            {...photo}
            label={
              place.vip_content ? "Explorer+ destination preview" : place.title
            }
            width={photoWidth}
            aspectRatio={row ? 1 : compact ? 1.85 : 1.65}
          />
          {place.vip_content && !row && (
            <View
              style={{
                position: "absolute",
                top: spacing.sm,
                right: action ? spacing.xxl + spacing.md : spacing.sm,
                backgroundColor: brand.goldWash,
                borderRadius: radius.pill,
                paddingHorizontal: layout === "shelf" ? spacing.xs : spacing.sm,
                paddingVertical: spacing.xs,
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.xs,
              }}
            >
              <Icon
                name={locked ? "lock" : "starFilled"}
                size={13}
                color={brand.goldInk}
              />
              {layout !== "shelf" && (
                <Text style={{ ...typography.caption, color: brand.goldInk }}>
                  Explorer+
                </Text>
              )}
            </View>
          )}
        </View>
        <View
          style={{
            padding: compact ? spacing.md : spacing.page,
            paddingRight: row && action ? spacing.xxl + spacing.sm : undefined,
            gap: spacing.xs,
            flex: row ? 1 : undefined,
          }}
        >
          <EditorialTitle
            size={compact ? "card" : "section"}
            numberOfLines={compact ? 2 : undefined}
            color={brand.photoInk}
          >
            {place.title}
          </EditorialTitle>
          <Text
            numberOfLines={compact ? 1 : undefined}
            style={{ ...typography.caption, color: brand.photoMuted }}
          >
            {context}
          </Text>
          {!row && !place.vip_content && place.travel_minutes != null && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.xs,
              }}
            >
              <Icon name="clock" size={14} color={brand.photoMuted} />
              <Text style={{ ...typography.caption, color: brand.photoMuted }}>
                {place.travel_minutes} min travel
              </Text>
            </View>
          )}
        </View>
        {row && !action && (
          <View style={{ paddingRight: spacing.md }}>
            <Icon name="chevron" size={18} color={brand.photoMuted} />
          </View>
        )}
      </Pressable>
      {action && (
        <View
          style={{
            position: "absolute",
            right: spacing.sm,
            top: row ? spacing.xs : spacing.sm,
          }}
        >
          {action}
        </View>
      )}
    </View>
  );
}
