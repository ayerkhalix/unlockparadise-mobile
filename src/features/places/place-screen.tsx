import {
  ScrollView,
  Text,
  View,
  Pressable,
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
import { ProtectedPhoto, PublicPhoto } from "@/components/public-photo";
import { EditorialTitle } from "@/components/editorial-title";
import { RoundAction } from "@/components/round-action";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import { mediaPhotos, publicPhotos } from "@/lib/api/places";
import { useAccount } from "@/lib/query/provider";
import { guideText } from "@/lib/media/guide-text";
import { usePlaceDetail, usePublicSummary } from "./queries";
import { DestinationCollectionActions } from "@/features/saved/destination-actions";
import { brand, radius, spacing, typography, useAppTheme } from "@/theme";

export function PlaceScreen({ preview = false }: { preview?: boolean }) {
  const params = useLocalSearchParams<{ id: string; planner?: string }>();
  const id =
    typeof params.id === "string" && /^[a-zA-Z0-9-]{1,120}$/.test(params.id)
      ? params.id
      : "";
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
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
  const protectedPhotos = Boolean(guide?.vip_content);
  const photos =
    guide && protectedPhotos
      ? mediaPhotos(guide)
      : place
        ? publicPhotos(place)
        : [];
  const DestinationPhoto = protectedPhotos ? ProtectedPhoto : PublicPhoto;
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
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingTop: spacing.md,
        paddingBottom: spacing.xxl + insets.bottom,
      }}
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
        <>
          <StatusPanel
            title={
              missing
                ? "Destination not found"
                : preview
                  ? "Preview unavailable"
                  : !identity && !restoring
                    ? "Sign in to view this destination"
                    : unavailable
                      ? "Destination guide unavailable"
                      : summary.isError || detail.isError
                        ? "Destination couldn’t load"
                        : restoring || checking || detail.isFetching
                          ? "Loading destination…"
                          : "Destination guide unavailable"
            }
            message={
              missing
                ? "This destination link is no longer available. Return to the map to find another place."
                : unavailable
                  ? "This guide may require an account or Explorer+ access. Return to the map to keep exploring."
                  : identity && !verifiedOwner && !checking
                    ? "Check your account access in Profile."
                    : undefined
            }
            loading={restoring || checking || detail.isFetching}
            onRetry={
              summary.isError || (detail.isError && !unavailable)
                ? () => {
                    if (!preview) void detail.refetch();
                  }
                : undefined
            }
          />
          {!preview && !missing && (
            <View style={{ paddingHorizontal: spacing.page }}>
              {signInAction}
            </View>
          )}
        </>
      ) : (
        <>
          <View
            style={{
              marginHorizontal: spacing.md,
              borderRadius: radius.card,
              backgroundColor: brand.photoPanel,
              overflow: "hidden",
            }}
          >
            <Pressable
              disabled={!photos.length || locked}
              accessibilityRole={
                !locked && photos.length ? "button" : undefined
              }
              accessibilityLabel={
                !locked && photos.length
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
              <DestinationPhoto
                {...photos[0]}
                label={locked ? "Explorer+ destination preview" : place.title}
                width={width - 2 * spacing.md}
                aspectRatio={1.65}
              />
              {!locked && photos.length > 0 && (
                <View
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    right: spacing.md,
                    bottom: spacing.md,
                    width: 42,
                    height: 42,
                    borderRadius: radius.pill,
                    backgroundColor: brand.photoPanel,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon name="photos" size={20} color={brand.photoInk} />
                </View>
              )}
            </Pressable>
            <View
              style={{
                padding: spacing.page,
                backgroundColor: brand.photoPanel,
                gap: spacing.sm,
              }}
            >
              <EditorialTitle
                selectable
                accessibilityRole="header"
                size="display"
                color={brand.photoInk}
              >
                {place.title}
              </EditorialTitle>
              {!!placeContext && (
                <Text
                  style={{ ...typography.caption, color: brand.photoMuted }}
                >
                  {placeContext}
                </Text>
              )}
              {!locked && place.travel_minutes !== null && (
                <Text style={{ ...typography.body, color: brand.photoMuted }}>
                  {place.travel_minutes} min travel time
                </Text>
              )}
            </View>
          </View>
          <View style={{ padding: spacing.page, gap: spacing.lg }}>
            {locked ? (
              <View style={{ gap: spacing.md }}>
                <Icon name="lock" color={colors.gold} />
                <Text
                  accessibilityRole="header"
                  style={{ ...typography.section, color: colors.text }}
                >
                  Explorer+ destination
                </Text>
                <Text style={{ ...typography.body, color: colors.muted }}>
                  Explorer+ opens this destination’s name, guide, photos and
                  location.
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
                {premium && verifiedOwner && (
                  <DestinationCollectionActions
                    key={verifiedOwner + place.id}
                    id={place.id}
                    verifiedGuide={!!guide}
                  />
                )}
                {!!guide &&
                  premium &&
                  verifiedOwner &&
                  params.planner !== "1" && (
                    <Action
                      label="Add to itinerary"
                      align="leading"
                      trailingIcon="add"
                      onPress={() =>
                        router.push({
                          pathname: "/trip-add-place",
                          params: { id: place.id },
                        })
                      }
                    />
                  )}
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
                {!!place.assets.length && (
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
                <>
                  {guide?.place_details ? (
                    <View style={{ gap: spacing.md }}>
                      {!!guideText(
                        guide.place_details.description ||
                          guide.place_details.content,
                      ) && (
                        <Text
                          selectable
                          style={{ ...typography.body, color: colors.text }}
                        >
                          {guideText(
                            guide.place_details.description ||
                              guide.place_details.content,
                          )}
                        </Text>
                      )}
                      <Text
                        accessibilityRole="header"
                        style={{ ...typography.section, color: colors.text }}
                      >
                        Getting there
                      </Text>
                      {guide.place_details.starting_point && (
                        <Text
                          selectable
                          style={{ ...typography.body, color: colors.muted }}
                        >
                          {guide.place_details.starting_point}
                        </Text>
                      )}
                      {guide.place_details.access_points.map((point, index) => (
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
                      ))}
                      {typeof latitude === "number" &&
                        typeof longitude === "number" && (
                          <Action
                            label="Destination: Open in Maps"
                            variant="secondary"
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
                        {!identity && !restoring
                          ? "Sign in to read the full guide"
                          : !verifiedOwner
                            ? restoring || checking
                              ? "Checking your account…"
                              : "Account access couldn’t be verified"
                            : detail.isPending
                              ? detail.isPaused
                                ? "Guide unavailable offline"
                                : "Loading the guide…"
                              : missing
                                ? "Guide no longer available"
                                : restricted
                                  ? "Guide access unavailable"
                                  : "Guide couldn’t load"}
                      </Text>
                      <Text style={{ ...typography.body, color: colors.muted }}>
                        {missing
                          ? "The guide may have moved. Return to the map to find another destination."
                          : restricted
                            ? "This account can’t open the full guide."
                            : "Your public destination information stays available here."}
                      </Text>
                      {signInAction}
                      {identity && !verifiedOwner && !checking && (
                        <Action
                          label="Check account access"
                          variant="secondary"
                          onPress={() => void retry()}
                        />
                      )}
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
                  {!!guide && (
                    <Action
                      label="Read destination reviews"
                      variant="secondary"
                      trailingIcon="chevron"
                      onPress={() =>
                        router.push({
                          pathname: "/place-reviews/[id]",
                          params: { id: guide.id },
                        })
                      }
                    />
                  )}
                </>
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
