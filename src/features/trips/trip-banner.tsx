import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { Trip } from "@/lib/api/trips";
import { EditorialTitle } from "@/components/editorial-title";
import { PhotoShade } from "@/components/photo-shade";
import { TripPhoto } from "./trip-photo";
import { tripDates } from "./model";
import { brand, spacing, useAppTheme } from "@/theme";

export function TripBanner({ trip }: { trip: Trip }) {
  const { width } = useWindowDimensions();
  const { colors, typography } = useAppTheme();
  const image = trip.items.find((stop) => stop.place?.image)?.place?.image;
  return (
    <View
      style={{
        overflow: "hidden",
        backgroundColor: image ? brand.photoInk : colors.raised,
        minHeight: image ? 152 : undefined,
        justifyContent: "flex-end",
      }}
    >
      {image && (
        <>
          <TripPhoto
            source={image}
            label={trip.title}
            size={width - 2 * spacing.page}
            style={[
              StyleSheet.absoluteFill,
              { height: "100%", backgroundColor: brand.photoInk },
            ]}
            fallbackColor={brand.photoPanel}
          />
          <PhotoShade />
        </>
      )}
      <View
        style={{
          paddingHorizontal: spacing.page,
          paddingVertical: spacing.md + spacing.xs,
          gap: spacing.xs,
        }}
      >
        <EditorialTitle
          size="title"
          color={image ? brand.photoPanel : colors.text}
          accessibilityRole="header"
        >
          {trip.title}
        </EditorialTitle>
        <Text
          style={{
            ...typography.caption,
            color: image ? brand.photoPanel : colors.muted,
          }}
        >
          {[trip.areas?.name, tripDates(trip.start_date, trip.end_date)]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      </View>
    </View>
  );
}
