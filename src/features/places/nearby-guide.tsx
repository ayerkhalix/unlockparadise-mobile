import { useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router } from "expo-router";
import { EditorialTitle } from "@/components/editorial-title";
import { Action } from "@/components/action";
import { Icon } from "@/components/icon";
import { ProtectedPhoto } from "@/components/public-photo";
import { photoCrop } from "@/lib/media/public-image";
import type { PlaceDetail } from "@/lib/api/places";
import { radius, spacing, useAppTheme } from "@/theme";

const kinds = {
  stay: "Stay",
  food: "Restaurant",
  coffee: "Coffee",
  activity: "Things to do",
  tour: "Tour",
  other: "Local stop",
};

export function NearbyGuide({ guide }: { guide: PlaceDetail }) {
  const { colors, typography } = useAppTheme();
  const [error, setError] = useState(false);
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(310, width - 2 * spacing.page - spacing.xl);
  const stays = [
    ["hotel", "Hotels"],
    ["resort", "Resorts"],
    ["guesthouse", "Guesthouses"],
    ["hostel", "Hostels"],
    ["campsite", "Campsites"],
    ["other", "Other stays"],
  ]
    .map(([type, title]) => ({
      title,
      items: guide.nearby.filter(
        (place) =>
          place.kind === "stay" && (place.stay_type ?? "other") === type,
      ),
    }))
    .filter(({ items }) => items.length);
  const local = [
    {
      title: "Nearby restaurants",
      items: guide.nearby.filter(({ kind }) => kind === "food"),
    },
    {
      title: "Other nearby places",
      items: guide.nearby.filter(
        ({ kind }) => kind !== "food" && kind !== "stay",
      ),
    },
  ].filter(({ items }) => items.length);
  function open(url: string) {
    setError(false);
    void Linking.openURL(url).catch(() => setError(true));
  }
  const card = {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    minHeight: 52,
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  };
  const localCard = (place: PlaceDetail["nearby"][number]) => (
    <View key={place.id} style={{ gap: spacing.sm }}>
      <Pressable
        style={card}
        accessibilityRole="link"
        onPress={() => open(place.maps_url)}
      >
        <Icon name="pin" size={22} color={colors.accent} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={{ ...typography.caption, color: colors.muted }}>
            {kinds[place.kind]}
          </Text>
          <EditorialTitle size="card">{place.name}</EditorialTitle>
          {!!place.note && (
            <Text style={{ ...typography.body, color: colors.muted }}>
              {place.note}
            </Text>
          )}
        </View>
        <Icon name="external" size={18} color={colors.accent} />
      </Pressable>
      {place.kind === "tour" && place.contact_phone && (
        <Action
          variant="secondary"
          label={"Call " + place.contact_phone}
          onPress={() =>
            open("tel:" + place.contact_phone!.replace(/[() -]/g, ""))
          }
        />
      )}
      {place.kind === "tour" && place.booking_url && (
        <Action
          variant="secondary"
          label="Book tour"
          trailingIcon="external"
          onPress={() => open(place.booking_url!)}
        />
      )}
    </View>
  );
  return (
    <View style={{ gap: spacing.lg }}>
      {!!stays.length && (
        <View style={{ gap: spacing.md }}>
          <EditorialTitle size="section" accessibilityRole="header">
            Accommodations
          </EditorialTitle>
          {stays.map(({ title, items }) => (
            <View key={title} style={{ gap: spacing.sm }}>
              <EditorialTitle size="card" accessibilityRole="header">
                {title}
              </EditorialTitle>
              {items.map(localCard)}
            </View>
          ))}
        </View>
      )}
      {!!guide.recommendations.length && (
        <View style={{ gap: spacing.md }}>
          <EditorialTitle accessibilityRole="header" size="section">
            Destinations nearby
          </EditorialTitle>
          <ScrollView
            horizontal
            nestedScrollEnabled
            directionalLockEnabled
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + spacing.sm}
            decelerationRate="fast"
            contentContainerStyle={{ gap: spacing.sm }}
          >
            {guide.recommendations.map((place) => {
              const image = place.image && photoCrop(place.image);
              return (
                <Pressable
                  key={place.id}
                  style={[card, { width: cardWidth }]}
                  accessibilityRole="link"
                  onPress={() =>
                    router.push({
                      pathname: "/place/[id]",
                      params: { id: place.id },
                    })
                  }
                >
                  {!!image && (
                    <View
                      style={{
                        width: 66,
                        borderRadius: radius.control,
                        overflow: "hidden",
                      }}
                    >
                      <ProtectedPhoto
                        {...image}
                        fromNonPremiumGuide={!place.vip}
                        width={66}
                        aspectRatio={1}
                        label=""
                      />
                    </View>
                  )}
                  <View style={{ flex: 1, gap: spacing.xs }}>
                    <EditorialTitle size="card">{place.title}</EditorialTitle>
                    <Text
                      style={{ ...typography.caption, color: colors.muted }}
                    >
                      {[place.category, place.area].filter(Boolean).join(" · ")}
                    </Text>
                  </View>
                  <Icon name="chevron" size={18} color={colors.accent} />
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}
      {local.map(({ title, items }) => (
        <View key={title} style={{ gap: spacing.sm }}>
          <EditorialTitle size="section" accessibilityRole="header">
            {title}
          </EditorialTitle>
          {items.map(localCard)}
        </View>
      ))}
      {error && (
        <Text
          accessibilityRole="alert"
          style={{ ...typography.caption, color: colors.danger }}
        >
          This link couldn’t open.
        </Text>
      )}
    </View>
  );
}
