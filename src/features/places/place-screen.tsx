import {
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  Linking,
  Platform,
  PixelRatio,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { Icon } from "@/components/icon";
import { PublicPhoto } from "@/components/public-photo";
import { EditorialTitle } from "@/components/editorial-title";
import { RoundAction } from "@/components/round-action";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import { mediaPhotos, publicPhotos } from "@/lib/api/places";
import { useAccount } from "@/lib/query/provider";
import { guideText } from "@/lib/media/guide-text";
import { usePlaceDetail, usePublicSummary } from "./queries";
import { DestinationExperience } from "./destination-experience";
import { DestinationCollectionActions } from "@/features/saved/destination-actions";
import { brand, radius, spacing, useAppTheme } from "@/theme";

export function PlaceScreen({ preview = false }: { preview?: boolean }) {
  const params = useLocalSearchParams<{ id: string; planner?: string }>();
  const id =
    typeof params.id === "string" && /^[a-zA-Z0-9-]{1,120}$/.test(params.id)
      ? params.id
      : "";
  const { colors, typography } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { identity, restoring, premium, verifiedOwner, checking, retry } =
    useAccount();
  const summary = usePublicSummary(id);
  const detail = usePlaceDetail(
    id,
    Boolean(summary.data?.vip_content),
    preview,
  );
  const guide =
    !preview && verifiedOwner && !detail.isError
      ? detail.data?.data
      : undefined;
  const place = guide || summary.data;
  const locked = Boolean(place?.vip_content && !guide);
  const photos = guide ? mediaPhotos(guide) : place ? publicPhotos(place) : [];
  const signInAction = !identity && !restoring && (
    <Action
      label="Sign in"
      variant="secondary"
      onPress={() => router.push("/sign-in")}
    />
  );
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
  const areaName = (summary.data ?? place)?.place_areas
    .map((row) => row.areas.name)
    .join(" · ");
  const categoryName = (summary.data ?? place)?.place_categories
    .map((row) => row.categories.name)
    .join(" · ");
  const placeContext = [categoryName, areaName].filter(Boolean).join(" · ");
  const latitude = guide?.place_details?.latitude;
  const longitude = guide?.place_details?.longitude;
  if (preview && place) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        style={{ backgroundColor: colors.surface }}
        contentContainerStyle={{
          paddingHorizontal: spacing.md,
          paddingTop: spacing.sm,
          paddingBottom: spacing.lg + insets.bottom,
          gap: spacing.sm,
        }}
      >
        {Platform.OS === "android" && (
          <View
            accessible={false}
            style={{
              width: 36,
              height: 4,
              alignSelf: "center",
              borderRadius: 2,
              backgroundColor: colors.line,
            }}
          />
        )}
        <View
          style={{
            borderRadius: radius.card,
            padding: spacing.md,
            backgroundColor: brand.photoPanel,
            gap: spacing.md,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: spacing.sm,
            }}
          >
            <View style={{ flex: 1, gap: spacing.xs, paddingTop: spacing.xs }}>
              <EditorialTitle accessibilityRole="header" color={brand.photoInk}>
                {place.title}
              </EditorialTitle>
              {!!placeContext && (
                <Text
                  style={{ ...typography.caption, color: brand.photoMuted }}
                >
                  {placeContext}
                </Text>
              )}
            </View>
            <RoundAction
              icon="close"
              label="Close preview"
              color={brand.photoMuted}
              onPress={() => router.back()}
            />
          </View>
          {photos[0] && (
            <PublicPhoto
              {...photos[0]}
              label={locked ? "Explorer+ public preview" : place.title}
              width={Math.min(
                width - 4 * spacing.md,
                Math.floor(640 / PixelRatio.get()),
              )}
              aspectRatio={2.15}
              style={{ borderRadius: radius.control }}
            />
          )}
          {locked && !premium ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
              }}
            >
              <Icon name="lock" size={16} color={brand.goldInk} />
              <Text
                style={{
                  ...typography.caption,
                  color: brand.photoMuted,
                  flex: 1,
                }}
              >
                Explorer+ unlocks the destination name, guide, photos and
                location.
              </Text>
            </View>
          ) : (
            <Action
              label="View destination"
              trailingIcon="arrow"
              onPress={() =>
                router.replace({
                  pathname: "/place/[id]",
                  params: { id: place.id },
                })
              }
            />
          )}
          {locked && signInAction}
          {premium && verifiedOwner && !locked && (
            <DestinationCollectionActions
              key={verifiedOwner + place.id}
              id={place.id}
              verifiedGuide={false}
            />
          )}
        </View>
      </ScrollView>
    );
  }

  if (!place) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingTop: insets.top + spacing.page,
          padding: spacing.page,
          gap: spacing.md,
        }}
      >
        <Action
          label="Back to exploring"
          variant="quiet"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/")
          }
        />
        <StatusPanel
          inset={false}
          title={
            missing
              ? "Destination not found"
              : !identity && !restoring
                ? "Sign in to view this destination"
                : unavailable
                  ? "Destination guide unavailable"
                  : detail.isError
                    ? "Destination couldn’t load"
                    : "Loading destination…"
          }
          message={
            missing
              ? "This destination link is no longer available."
              : unavailable
                ? "This guide may require an account or Explorer+ access."
                : undefined
          }
          loading={restoring || checking || detail.isFetching}
          onRetry={
            detail.isError && !unavailable
              ? () => void detail.refetch()
              : undefined
          }
        />
        {!missing && signInAction}
      </ScrollView>
    );
  }
  const bodyStyle = { ...typography.body, color: brand.photoInk };
  const supportingStyle = { ...typography.body, color: brand.photoMuted };
  const description = guideText(
    guide?.place_details?.description || guide?.place_details?.content,
  );
  const readReviews = guide
    ? () =>
        router.push({
          pathname: "/place-reviews/[id]",
          params: { id: guide.id },
        })
    : undefined;
  const overview = (
    <>
      <EditorialTitle color={brand.photoInk} size="section">
        About {locked ? "this destination" : place.title}
      </EditorialTitle>
      {locked ? (
        <View style={{ gap: spacing.md }}>
          <Text style={supportingStyle}>
            Explorer+ opens this destination’s name, guide, photos and location.
          </Text>
          {signInAction}
          {premium && (
            <Action
              label="Retry guide"
              variant="secondary"
              busy={detail.isFetching}
              onPress={() => void detail.refetch()}
            />
          )}
        </View>
      ) : (
        <>
          {!!description && (
            <Text selectable style={bodyStyle}>
              {description}
            </Text>
          )}
          {!guide && (
            <View style={{ gap: spacing.md }}>
              <Text style={bodyStyle}>
                {!identity && !restoring
                  ? "Sign in to read the full guide"
                  : !verifiedOwner
                    ? "Check your account to read the guide"
                    : detail.isPaused
                      ? "Guide unavailable offline"
                      : detail.isFetching
                        ? "Loading the guide…"
                        : "Guide unavailable"}
              </Text>
              {signInAction}
              {!!identity && !verifiedOwner && (
                <Action
                  label="Check account access"
                  onPress={() => void retry()}
                />
              )}
              {detail.isError && !unavailable && (
                <Action
                  label="Retry guide"
                  variant="secondary"
                  busy={detail.isFetching}
                  onPress={() => void detail.refetch()}
                />
              )}
            </View>
          )}
          {(place.travel_minutes != null || !!place.accessibility.length) && (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: spacing.md,
              }}
            >
              {place.travel_minutes != null && (
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: "#d9e4e8",
                    borderRadius: radius.card,
                    padding: spacing.md,
                    gap: spacing.sm,
                    minWidth: 128,
                  }}
                >
                  <Icon name="clock" color={brand.photoMuted} size={21} />
                  <Text style={bodyStyle}>
                    {place.travel_minutes} min travel
                  </Text>
                </View>
              )}
              {!!place.accessibility.length && (
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: "#d9e4e8",
                    borderRadius: radius.card,
                    padding: spacing.md,
                    gap: spacing.sm,
                    flex: 1,
                    minWidth: 140,
                  }}
                >
                  <Icon name="compass" color={brand.photoMuted} size={21} />
                  <Text style={bodyStyle}>
                    {place.accessibility.join(" · ")}
                  </Text>
                </View>
              )}
            </View>
          )}
          {!!place.assets.length && (
            <View style={{ gap: spacing.sm }}>
              <EditorialTitle size="section" color={brand.photoInk}>
                At this destination
              </EditorialTitle>
              <Text style={supportingStyle}>{place.assets.join(" · ")}</Text>
            </View>
          )}
          {readReviews && (
            <Action
              label="Read destination reviews"
              variant="secondary"
              align="leading"
              trailingIcon="chevron"
              onPress={readReviews}
            />
          )}
        </>
      )}
    </>
  );
  const directions = guide?.place_details && (
    <>
      <EditorialTitle size="section" color={brand.photoInk}>
        Getting there
      </EditorialTitle>
      {!!guide.place_details.starting_point && (
        <Text selectable style={supportingStyle}>
          {guide.place_details.starting_point}
        </Text>
      )}
      {guide.place_details.access_points.map((point, index) => (
        <View key={index} style={{ gap: spacing.sm }}>
          <Text style={bodyStyle}>{point.name}</Text>
          <Text selectable style={supportingStyle}>
            {point.directions}
          </Text>
          <Action
            label={`${point.type}: Open in Maps`}
            variant="secondary"
            trailingIcon="pin"
            onPress={() => void openMaps(point.latitude, point.longitude)}
          />
        </View>
      ))}
      {typeof latitude === "number" && typeof longitude === "number" && (
        <Action
          label="Destination: Open in Maps"
          trailingIcon="pin"
          onPress={() => void openMaps(latitude, longitude)}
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
    </>
  );
  const tips =
    guide?.place_details?.description &&
    guide.place_details.content &&
    guide.place_details.description !== guide.place_details.content ? (
      <>
        <EditorialTitle size="section" color={brand.photoInk}>
          Visitor information
        </EditorialTitle>
        <Text selectable style={bodyStyle}>
          {guideText(guide.place_details.content)}
        </Text>
      </>
    ) : undefined;
  return (
    <DestinationExperience
      id={place.id}
      title={place.title}
      context={placeContext}
      photos={photos}
      accountMedia={!!guide}
      fromNonPremiumGuide={guide?.vip_content === false}
      locked={locked}
      travel={place.travel_minutes}
      overview={overview}
      directions={directions}
      tips={tips}
      reviews={readReviews}
      actions={
        premium && verifiedOwner && !locked ? (
          <View style={{ gap: spacing.sm }}>
            <View
              style={{
                flexDirection:
                  fontScale >= 1.4 || width < 360 ? "column" : "row",
                gap: spacing.sm,
                alignItems: "stretch",
              }}
            >
              <DestinationCollectionActions
                key={verifiedOwner + place.id}
                id={place.id}
                verifiedGuide={!!guide}
                compact
              />
              {!!guide && params.planner !== "1" && (
                <Action
                  label="Add to itinerary"
                  displayLabel="Add to trip"
                  trailingIcon="trips"
                  style={{ flex: 1 }}
                  onPress={() =>
                    router.push({
                      pathname: "/trip-add-place",
                      params: { id: place.id },
                    })
                  }
                />
              )}
            </View>
          </View>
        ) : undefined
      }
    />
  );
}
