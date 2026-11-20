import {
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  Linking,
  Platform,
  PixelRatio,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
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
import { useGuideCategory, usePlaceDetail, usePlaceSummary } from "./queries";
import { DestinationOverview } from "./destination-overview";
import { DestinationExperience } from "./destination-experience";
import { DestinationCollectionActions } from "@/features/saved/destination-actions";
import { DestinationReviewFeed } from "@/features/reviews/destination-reviews";
import { brand, guideSurface, radius, spacing, useAppTheme } from "@/theme";

export function PlaceScreen({ preview = false }: { preview?: boolean }) {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id: string;
    planner?: string;
    section?: string;
  }>();
  const id =
    typeof params.id === "string" && /^[a-zA-Z0-9-]{1,120}$/.test(params.id)
      ? params.id
      : "";
  const { colors, scheme, typography } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { identity, restoring, premium, verifiedOwner, checking, retry } =
    useAccount();
  const summary = usePlaceSummary(id);
  const detail = usePlaceDetail(id, Boolean(summary?.vip_content), preview);
  const guide =
    !preview && verifiedOwner && !detail.isError
      ? detail.data?.data
      : undefined;
  const category = useGuideCategory(guide, summary);
  const place = guide || summary;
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
  const areaName = (summary ?? place)?.place_areas
    .map((row) => row.areas.name)
    .join(" · ");
  const categoryName = (summary ?? place)?.place_categories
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
  const surface = guideSurface[scheme];
  const bodyStyle = { ...typography.body, color: surface.ink };
  const supportingStyle = { ...typography.body, color: surface.muted };
  const overview = locked ? (
    <View style={{ gap: spacing.md }}>
      <EditorialTitle
        accessibilityRole="header"
        color={surface.ink}
        size="section"
      >
        About this destination
      </EditorialTitle>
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
    <View style={{ gap: spacing.lg }}>
      <DestinationOverview
        place={place}
        detail={guide?.place_details}
        category={category}
      />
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
            <Action label="Check account access" onPress={() => void retry()} />
          )}
          {detail.isError && !unavailable && (
            <Action
              label="Retry guide"
              variant="secondary"
              onPress={() => void detail.refetch()}
            />
          )}
        </View>
      )}
    </View>
  );
  const visitorInfo = guide?.place_details;
  const minutes = (value: number | null | undefined) =>
    value == null ? undefined : `${value} min`;
  const savedModes = (["Motorcycle", "Car", "4x4", "Boat"] as const).map(
    (mode) =>
      [
        `${mode} access`,
        minutes(visitorInfo?.transport_minutes?.[mode]),
      ] as const,
  );
  const hasJourney =
    visitorInfo?.boat_required ||
    visitorInfo?.departure_port?.trim() ||
    visitorInfo?.road_minutes != null ||
    visitorInfo?.boat_minutes != null ||
    savedModes.some(([, value]) => value);
  const journey = (
    [
      [
        "Starting point",
        visitorInfo?.starting_point ||
          (hasJourney ? visitorInfo?.journey_start : undefined),
      ],
      ["Road to port", minutes(visitorInfo?.road_minutes)],
      ["Departure or access point", visitorInfo?.departure_port],
      ["Boat ride", minutes(visitorInfo?.boat_minutes)],
      ["Boat access", visitorInfo?.boat_required ? "Required" : undefined],
      ...savedModes,
    ] as const
  ).filter(([, value]) => value?.trim());
  const directions = visitorInfo && (
    <>
      <EditorialTitle size="section" color={surface.ink}>
        Getting there
      </EditorialTitle>
      {journey.length > 0 && (
        <View
          style={{
            backgroundColor: surface.quiet,
            borderColor: surface.line,
            borderWidth: 1,
            borderRadius: radius.card,
            padding: spacing.md,
            gap: spacing.md,
          }}
        >
          {journey.map(([label, value]) => (
            <View key={label} style={{ gap: spacing.xs }}>
              <Text style={{ ...typography.label, color: surface.ink }}>
                {label}
              </Text>
              <Text selectable style={supportingStyle}>
                {value}
              </Text>
            </View>
          ))}
        </View>
      )}
      {visitorInfo.access_points.map((point, index) => (
        <View key={index} style={{ gap: spacing.sm }}>
          <Text style={bodyStyle}>{point.name}</Text>
          {!!point.directions.trim() && (
            <Text selectable style={supportingStyle}>
              {point.directions}
            </Text>
          )}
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
          style={{ ...typography.body, color: surface.danger }}
        >
          {mapsError}
        </Text>
      )}
    </>
  );
  const original = guideText(visitorInfo?.content);
  const visitorNotes =
    original &&
    guideText(visitorInfo?.description) &&
    original !== guideText(visitorInfo?.description) ? (
      <>
        <EditorialTitle size="section" color={surface.ink}>
          Visitor information
        </EditorialTitle>
        <Text selectable style={bodyStyle}>
          {original}
        </Text>
      </>
    ) : undefined;
  const canAddToItinerary = !!guide && params.planner !== "1";
  const inlineActions = canAddToItinerary && width >= 400 && fontScale < 1.2;
  return (
    <DestinationExperience
      id={place.id}
      title={place.title}
      context={placeContext}
      photos={photos}
      accountMedia={!!guide}
      fromNonPremiumGuide={guide?.vip_content === false}
      locked={locked}
      overview={
        <>
          {overview}
          {visitorNotes}
        </>
      }
      directions={directions}
      initialReviews={params.section === "reviews"}
      reviews={
        guide && verifiedOwner
          ? (scroll) => (
              <DestinationReviewFeed
                key={verifiedOwner + guide.id}
                owner={verifiedOwner}
                place={guide.id}
                scroll={scroll}
              />
            )
          : undefined
      }
      actions={
        premium && verifiedOwner && !locked ? (
          <View
            style={{
              flexDirection: inlineActions ? "row" : "column",
              gap: spacing.sm,
              alignItems: inlineActions ? "flex-start" : "stretch",
            }}
          >
            <DestinationCollectionActions
              key={verifiedOwner + place.id}
              id={place.id}
              verifiedGuide={!!guide}
              compact
              inline={inlineActions}
            />
            {canAddToItinerary && (
              <Action
                label="Add to Itinerary"
                trailingIcon={
                  fontScale < 1.3 && width >= (inlineActions ? 455 : 355)
                    ? "trips"
                    : undefined
                }
                style={
                  inlineActions
                    ? { flex: 1.35, paddingHorizontal: spacing.sm }
                    : { alignItems: "stretch" }
                }
                onPress={() =>
                  router.push({
                    pathname: "/trip-add-place",
                    params: { id: place.id },
                  })
                }
              />
            )}
          </View>
        ) : undefined
      }
    />
  );
}
