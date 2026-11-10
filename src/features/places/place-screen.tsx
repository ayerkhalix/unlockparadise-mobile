import {
  ScrollView,
  Text,
  View,
  Pressable,
  useWindowDimensions,
  Linking,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { Icon } from "@/components/icon";
import { PublicPhoto } from "@/components/public-photo";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import { publicPhotos } from "@/lib/api/places";
import { guideText } from "@/lib/media/guide-text";
import { usePlaceDetail, usePublicSummary } from "./queries";
import { brand, radius, spacing, typography, useAppTheme } from "@/theme";

export function PlaceScreen({ preview = false }: { preview?: boolean }) {
  const params = useLocalSearchParams<{ id: string }>();
  const id =
    typeof params.id === "string" && /^[a-zA-Z0-9-]{1,120}$/.test(params.id)
      ? params.id
      : "";
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const summary = usePublicSummary(id);
  const detail = usePlaceDetail(
    id,
    preview || Boolean(summary.data?.vip_content),
  );
  const place = summary.data || detail.data?.data;
  const locked = place?.vip_content;
  const photos = place ? publicPhotos(place) : [];
  const [mapsError, setMapsError] = useState("");
  async function openMaps(latitude: number, longitude: number) {
    setMapsError("");
    try {
      await Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
      );
    } catch {
      setMapsError(
        "Maps couldn’t open. Try again when a maps app or browser is available.",
      );
    }
  }
  const restricted =
    detail.error instanceof ApiError && detail.error.status === 403;
  const missing =
    !id || (detail.error instanceof ApiError && detail.error.status === 404);
  const unavailable = restricted || missing;
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: spacing.xxl + insets.bottom }}
    >
      {preview && (
        <View style={{ alignItems: "flex-end", paddingHorizontal: spacing.md }}>
          <Action
            label="Close preview"
            variant="quiet"
            onPress={() => router.back()}
          />
        </View>
      )}
      {!place ? (
        <StatusPanel
          title={
            missing
              ? "Destination not found"
              : preview
                ? "Preview unavailable"
                : unavailable
                  ? "Destination guide unavailable"
                  : summary.isError || detail.isError
                    ? "Destination couldn’t load"
                    : "Loading destination…"
          }
          message={
            missing
              ? "This destination link is no longer available. Return to the map to find another place."
              : unavailable
                ? "This guide may require an account or Explorer+ access. Return to the map to keep exploring."
                : "Your place on the map is kept while you’re here."
          }
          loading={summary.isFetching || detail.isFetching}
          onRetry={
            summary.isError || (detail.isError && !unavailable)
              ? () => {
                  if (!preview) void detail.refetch();
                }
              : undefined
          }
        />
      ) : (
        <>
          <Pressable
            disabled={!photos.length || preview || locked}
            accessibilityRole={
              !preview && !locked && photos.length ? "button" : undefined
            }
            accessibilityLabel={
              !preview && !locked
                ? `Open ${place.title} photo gallery`
                : undefined
            }
            onPress={() =>
              router.push({
                pathname: "/gallery/[id]",
                params: { id: place.id },
              })
            }
          >
            <PublicPhoto
              {...photos[0]}
              label={locked ? "Explorer+ destination preview" : place.title}
              width={width}
              aspectRatio={preview ? 2.2 : 4 / 3}
            />
          </Pressable>
          <View
            style={{
              padding: spacing.page,
              backgroundColor: brand.photoPanel,
              gap: spacing.sm,
            }}
          >
            {!!place.place_areas.length && (
              <Text style={{ ...typography.caption, color: brand.photoMuted }}>
                {place.place_areas.map((row) => row.areas.name).join(" · ")}
                {place.place_categories.length
                  ? ` · ${place.place_categories.map((row) => row.categories.name).join(" · ")}`
                  : ""}
              </Text>
            )}
            <Text
              selectable
              accessibilityRole="header"
              style={{ ...typography.title, color: brand.photoInk }}
            >
              {place.title}
            </Text>
            {!locked && place.travel_minutes !== null && (
              <Text style={{ ...typography.body, color: brand.photoMuted }}>
                {place.travel_minutes} min travel time
              </Text>
            )}
            {!preview && !locked && photos.length > 0 && (
              <Text style={{ ...typography.caption, color: brand.photoMuted }}>
                Tap the photo to view{" "}
                {photos.length === 1
                  ? "full screen"
                  : `all ${photos.length} photos`}
                .
              </Text>
            )}
          </View>
          <View style={{ padding: spacing.page, gap: spacing.lg }}>
            {locked ? (
              <View style={{ gap: spacing.md }}>
                <Icon name="lock" color={colors.gold} />
                <Text
                  accessibilityRole="header"
                  style={{ ...typography.section, color: colors.text }}
                >
                  A little further off the beaten path.
                </Text>
                <Text style={{ ...typography.body, color: colors.muted }}>
                  Explorer+ opens this destination’s name, guide, photos and
                  location.
                </Text>
                <Text style={{ ...typography.caption, color: colors.muted }}>
                  You’re viewing its public preview. Sign-in isn’t available in
                  this preview app yet.
                </Text>
              </View>
            ) : (
              <>
                {!!place.accessibility.length && (
                  <View style={{ gap: spacing.sm }}>
                    <Text
                      accessibilityRole="header"
                      style={{ ...typography.label, color: colors.muted }}
                    >
                      Accessible by
                    </Text>
                    <Text
                      selectable
                      style={{ ...typography.body, color: colors.text }}
                    >
                      {place.accessibility.join(" · ")}
                    </Text>
                  </View>
                )}
                {!preview && !!place.assets.length && (
                  <View style={{ gap: spacing.sm }}>
                    <Text
                      accessibilityRole="header"
                      style={{ ...typography.section, color: colors.text }}
                    >
                      At this destination
                    </Text>
                    <Text
                      selectable
                      style={{ ...typography.body, color: colors.text }}
                    >
                      {place.assets.join(" · ")}
                    </Text>
                  </View>
                )}
                {preview ? (
                  <Action
                    label="View destination"
                    onPress={() =>
                      router.replace({
                        pathname: "/place/[id]",
                        params: { id: place.id },
                      })
                    }
                  />
                ) : (
                  <>
                    {detail.data?.data.place_details ? (
                      <View style={{ gap: spacing.md }}>
                        {!!guideText(
                          detail.data.data.place_details.description ||
                            detail.data.data.place_details.content,
                        ) && (
                          <Text
                            selectable
                            style={{ ...typography.body, color: colors.text }}
                          >
                            {guideText(
                              detail.data.data.place_details.description ||
                                detail.data.data.place_details.content,
                            )}
                          </Text>
                        )}
                        <Text
                          accessibilityRole="header"
                          style={{ ...typography.section, color: colors.text }}
                        >
                          Getting there
                        </Text>
                        {detail.data.data.place_details.starting_point && (
                          <Text
                            selectable
                            style={{ ...typography.body, color: colors.muted }}
                          >
                            {detail.data.data.place_details.starting_point}
                          </Text>
                        )}
                        {detail.data.data.place_details.access_points.map(
                          (point, index) => (
                            <View key={index} style={{ gap: spacing.sm }}>
                              <Text
                                style={{
                                  ...typography.body,
                                  color: colors.text,
                                }}
                              >
                                {point.name}
                              </Text>
                              <Text
                                style={{
                                  ...typography.body,
                                  color: colors.muted,
                                }}
                              >
                                {point.directions}
                              </Text>
                              <Action
                                label={`${point.type}: Open in Maps`}
                                variant="secondary"
                                onPress={() =>
                                  void openMaps(point.latitude, point.longitude)
                                }
                              />
                            </View>
                          ),
                        )}
                        {detail.data.data.place_details.latitude !== null &&
                          detail.data.data.place_details.longitude !== null && (
                            <Action
                              label="Destination: Open in Maps"
                              variant="secondary"
                              onPress={() =>
                                void openMaps(
                                  detail.data!.data.place_details!.latitude!,
                                  detail.data!.data.place_details!.longitude!,
                                )
                              }
                            />
                          )}
                        {!!mapsError && (
                          <Text
                            accessibilityRole="alert"
                            style={{ ...typography.body, color: colors.danger }}
                          >
                            {mapsError}
                          </Text>
                        )}
                      </View>
                    ) : (
                      <View
                        style={{
                          gap: spacing.sm,
                          backgroundColor: colors.raised,
                          padding: spacing.page,
                          borderRadius: radius.card,
                        }}
                      >
                        <Text
                          accessibilityRole="header"
                          style={{ ...typography.label, color: colors.text }}
                        >
                          {detail.isPending
                            ? detail.isPaused
                              ? "Guide unavailable offline"
                              : "Loading the guide…"
                            : missing
                              ? "Guide no longer available"
                              : restricted
                                ? "The full guide needs an account"
                                : "Guide couldn’t load"}
                        </Text>
                        <Text
                          style={{ ...typography.body, color: colors.muted }}
                        >
                          {missing
                            ? "The guide may have moved. Return to the map to find another destination."
                            : restricted
                              ? "You can browse this public preview now. Full guides and directions need an account; sign-in isn’t available here yet."
                              : "Your public destination information stays available here."}
                        </Text>
                        {detail.isError && !unavailable && (
                          <Action
                            label="Retry guide"
                            variant="secondary"
                            onPress={() => void detail.refetch()}
                            busy={detail.isFetching}
                          />
                        )}
                      </View>
                    )}
                  </>
                )}
              </>
            )}
          </View>
        </>
      )}
      {!preview && (
        <View style={{ paddingHorizontal: spacing.page }}>
          <Action
            label="Back to exploring"
            variant="secondary"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
          />
        </View>
      )}
    </ScrollView>
  );
}
