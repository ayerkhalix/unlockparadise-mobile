import { Text, View, useWindowDimensions } from "react-native";
import type { Trip } from "@/lib/api/trips";
import { EditorialTitle } from "@/components/editorial-title";
import { PhotoShade } from "@/components/photo-shade";
import { TripPhoto } from "./trip-photo";
import { tripDates } from "./model";
import { radius, spacing, typography, useAppTheme } from "@/theme";

export function TripBanner({ trip }: { trip: Trip }) {
  const { width } = useWindowDimensions();
  const { colors } = useAppTheme();
  const image = trip.items.find((stop) => stop.place?.image)?.place?.image;
  return (
    <View
      style={{
        borderRadius: radius.sheet,
        overflow: "hidden",
        backgroundColor: colors.raised,
        minHeight: image ? 168 : undefined,
      }}
    >
      {image && (
        <>
          <TripPhoto
            source={image}
            label={trip.title}
            size={width - 2 * spacing.page}
            aspectRatio={2.1}
          />
          <PhotoShade />
        </>
      )}
      <View
        style={{
          position: image ? "absolute" : "relative",
          bottom: image ? 0 : undefined,
          left: 0,
          right: 0,
          padding: spacing.page,
          gap: spacing.sm,
        }}
      >
        <EditorialTitle
          size="title"
          color={image ? "#ffffff" : colors.text}
          accessibilityRole="header"
        >
          {trip.title}
        </EditorialTitle>
        <Text
          style={{
            ...typography.caption,
            color: image ? "#ffffff" : colors.muted,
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
