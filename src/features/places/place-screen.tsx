import {
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  Linking,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InfoDialog } from "@/components/info-dialog";
import { Action } from "@/components/action";
import { MembershipComparison } from "@/features/profile/membership-comparison";
import { Icon } from "@/components/icon";
import { journeyLegs, journeyTotal, legDuration } from "./journey";
import { transportIcon } from "./travel-icons";
import { EditorialTitle } from "@/components/editorial-title";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import { mediaPhotos, publicPhotos } from "@/lib/api/places";
import { useAccount } from "@/lib/query/provider";
import { guideText } from "@/lib/media/guide-text";
import { useGuideCategory, usePlaceDetail, usePlaceSummary } from "./queries";
import {
  DestinationOverview,
  DestinationTravelNotes,
} from "./destination-overview";
import { DestinationMap } from "./destination-map";
import { DestinationExperience } from "./destination-experience";
import { DestinationCollectionActions } from "@/features/saved/destination-actions";
import { DestinationReviewFeed } from "@/features/reviews/destination-reviews";
import { NearbyGuide } from "./nearby-guide";
import { guideSurface, radius, spacing, useAppTheme } from "@/theme";

export function PlaceScreen() {
  const [unlockInfo, setUnlockInfo] = useState(false);
  const router = useRouter();
  const params = useLocalSearchParams<{
    id: string;
    trip?: string;
    day?: string;
    section?: string;
    source?: string;
  }>();
  const fromExplore =
    params.source === "explore" && typeof params.trip === "string";
  const id =
    typeof params.id === "string" && /^[a-zA-Z0-9-]{1,120}$/.test(params.id)
      ? params.id
      : "";
  const { scheme, typography } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { identity, restoring, premium, verifiedOwner, checking, retry } =
    useAccount();
  const summaryQuery = usePlaceSummary(id);
  const summary = summaryQuery.data;
  const detail = usePlaceDetail(id, Boolean(summary?.vip_content));
  const terminalGuideError =
    detail.error instanceof ApiError &&
    [401, 403, 404].includes(detail.error.status);
  const guide =
    verifiedOwner && !terminalGuideError ? detail.data?.data : undefined;
  const category = useGuideCategory(guide, summary);
  const place = guide || summary;
  const display = guide?.display?.visible;
  // The Explorer+ feed already contains the authorized cover. Don't switch
  // to the guest teaser (or an empty hero) while fetching the full guide.
  const memberSummary =
    summaryQuery.memberMedia && verifiedOwner && premium && !terminalGuideError
      ? summary
      : undefined;
  const locked = Boolean(place?.vip_content && !guide && !memberSummary);
  const memberPhotos = guide
    ? mediaPhotos(guide)
    : memberSummary
      ? mediaPhotos(memberSummary)
      : [];
  const accountGallery = memberPhotos.length > 0;
  const gallery = accountGallery
    ? memberPhotos
    : summary
      ? publicPhotos(summary)
      : [];
  const photos = display?.gallery === false ? gallery.slice(0, 1) : gallery;
  const signInAction = !identity && !restoring && (
    <Action
      label="Sign in"
      variant="secondary"
      onPress={() => router.push("/sign-in")}
    />
  );
  const restricted =
    detail.error instanceof ApiError && detail.error.status === 403;
  const publicMissing =
    summaryQuery.error instanceof ApiError && summaryQuery.error.status === 404;
  const guideMissing =
    detail.error instanceof ApiError && detail.error.status === 404;
  const unavailable = restricted || guideMissing;
  const areaName = (summary ?? place)?.place_areas
    .map((row) => row.areas.name)
    .join(" · ");
  const categoryName = (summary ?? place)?.place_categories
    .map((row) => row.categories.name)
    .join(" · ");
  const placeContext = [categoryName, areaName].filter(Boolean).join(" · ");
  const latitude = guide?.place_details?.latitude;
  const longitude = guide?.place_details?.longitude;
  if (!place) {
    const loading =
      Boolean(id) &&
      (restoring || checking || summaryQuery.isFetching || detail.isFetching);
    const missing = !id || (!loading && (publicMissing || guideMissing));
    const offline = summaryQuery.isPaused || detail.isPaused;
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingTop: insets.top + spacing.page,
          padding: spacing.page,
          paddingBottom: spacing.page + insets.bottom,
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
              : loading
                ? "Loading destination…"
                : offline
                  ? "Destination unavailable offline"
                  : "Destination couldn’t load"
          }
          message={
            missing
              ? "This destination link is no longer available."
              : undefined
          }
          loading={loading}
          skeleton="guide"
          onRetry={
            !loading && !missing
              ? () => {
                  void summaryQuery.refetch();
                  if (verifiedOwner && detail.isError && !unavailable)
                    void detail.refetch();
                }
              : undefined
          }
        />
      </ScrollView>
    );
  }
  const surface = guideSurface[scheme];
  const bodyStyle = { ...typography.body, color: surface.ink };
  const supportingStyle = { ...typography.body, color: surface.muted };
  const overview = locked ? (
    <View style={{ gap: spacing.md }}>
      {restoring || (!verifiedOwner && identity && checking) ? (
        <StatusPanel
          title="Loading guide"
          loading
          skeleton="details"
          inset={false}
        />
      ) : premium ? (
        <StatusPanel
          title={detail.isFetching ? "Loading the guide" : "Guide unavailable"}
          loading={detail.isFetching}
          skeleton="details"
          inset={false}
          onRetry={detail.isFetching ? undefined : () => void detail.refetch()}
        />
      ) : identity && !verifiedOwner ? (
        <Action label="Retry" onPress={() => void retry()} />
      ) : (
        <>
          <Text style={supportingStyle}>
            See the destination’s name, full guide, photos, and exact location
            with Explorer+.
          </Text>
          <MembershipComparison guest={!identity} />
          <Action
            label={identity ? "Explore Explorer+" : "Register for Explorer+"}
            trailingIcon="arrow"
            onPress={() =>
              router.push(identity ? "/membership-details" : "/sign-up")
            }
          />
          {!identity && (
            <Action
              label="Sign in to check access"
              variant="quiet"
              onPress={() => router.push("/sign-in")}
            />
          )}
        </>
      )}
    </View>
  ) : (
    <View style={{ gap: spacing.lg }}>
      <DestinationOverview
        place={place}
        detail={guide?.place_details}
        category={category}
        display={display}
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
  const legs = visitorInfo ? journeyLegs(visitorInfo, place.title) : [];
  const total = journeyTotal(legs);
  const journey = (
    [
      [
        "Starting point",
        !legs.length ? visitorInfo?.starting_point : undefined,
      ],
      ["Boat access", visitorInfo?.boat_required ? "Required" : undefined],
      ...(display?.accessible_by === false ? [] : savedModes),
    ] as const
  ).filter(([, value]) => value?.trim());
  const original = guideText(visitorInfo?.content);
  const visitorNotes =
    display?.description !== false &&
    original &&
    guideText(visitorInfo?.description) &&
    original !== guideText(visitorInfo?.description) ? (
      <>
        <EditorialTitle size="section" color={surface.ink}>
          Guide notes
        </EditorialTitle>
        <Text selectable style={bodyStyle}>
          {original}
        </Text>
      </>
    ) : undefined;
  const directions = visitorInfo && (
    <>
      <EditorialTitle size="section" color={surface.ink}>
        Getting there
      </EditorialTitle>
      {display?.travel_time !== false && (
        <DestinationTravelNotes
          place={place}
          detail={visitorInfo}
          category={category}
          display={display}
        />
      )}
      {display?.travel_time !== false && !!legs.length && (
        <View
          style={{
            padding: spacing.md,
            gap: spacing.md,
            backgroundColor: surface.quiet,
            borderWidth: 1,
            borderColor: surface.line,
            borderRadius: radius.card,
          }}
        >
          <EditorialTitle size="card" color={surface.ink}>
            Travel legs
          </EditorialTitle>
          {legs.map((leg, index) => (
            <View
              key={index}
              style={{
                flexDirection: "row",
                alignItems: "flex-start",
                gap: spacing.sm,
              }}
            >
              <Icon
                name={transportIcon(leg.mode)}
                color={surface.accent}
                size={20}
              />
              <View style={{ flex: 1, gap: spacing.xs }}>
                <Text style={{ ...typography.labelStrong, color: surface.ink }}>
                  {leg.from} → {leg.to}
                </Text>
                <Text style={supportingStyle}>
                  {leg.mode} ·{" "}
                  {leg.minutes == null
                    ? "Time unavailable"
                    : legDuration(leg.minutes, leg.max_minutes ?? leg.minutes)}
                </Text>
                {leg.wait_minutes != null && (
                  <Text style={{ ...typography.caption, color: surface.muted }}>
                    Transfer wait · {legDuration(leg.wait_minutes)}
                  </Text>
                )}
              </View>
            </View>
          ))}
          {total && (
            <Text style={{ ...typography.labelStrong, color: surface.ink }}>
              {legDuration(total.min, total.max)} travel time
            </Text>
          )}
        </View>
      )}
      {display?.travel_time !== false && journey.length > 0 && (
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
      {display?.area_location !== false &&
        typeof latitude === "number" &&
        typeof longitude === "number" && (
          <>
            <EditorialTitle size="card" color={surface.ink}>
              {guide?.display?.location ?? "Location"}
            </EditorialTitle>
            <DestinationMap
              destination={[longitude, latitude]}
              accessPoints={visitorInfo.access_points}
            />
          </>
        )}
      {display?.area_location !== false &&
        visitorInfo.access_points.map((point, index) => (
          <View key={index} style={{ gap: spacing.sm }}>
            <Text style={bodyStyle}>{point.name}</Text>
            {!!point.directions.trim() && (
              <Text selectable style={supportingStyle}>
                {point.directions}
              </Text>
            )}
          </View>
        ))}
      {guide && (
        <ArrangeDestinationTrip facts={guide.place_details?.guide_facts} />
      )}
      {visitorNotes}
    </>
  );
  const canAddToItinerary = !!guide;
  const inlineActions = canAddToItinerary && width >= 360 && fontScale < 1.2;
  const startUnlocking = !fromExplore && guide && (
    <Action
      label="Start unlocking"
      subtitle="Begin your trip"
      trailingIcon="navigation"
      iconPlacement="leading"
      style={{
        minHeight: 64,
        ...(inlineActions && premium && verifiedOwner
          ? { flex: 2.2, paddingHorizontal: spacing.sm }
          : undefined),
      }}
      onPress={() => setUnlockInfo(true)}
    />
  );
  return (
    <>
      <DestinationExperience
        id={place.id}
        title={place.title}
        context={placeContext}
        photos={photos}
        galleryLabel={
          display?.gallery === false ? null : guide?.display?.gallery
        }
        accountMedia={accountGallery}
        fromNonPremiumGuide={place.vip_content === false}
        locked={locked}
        overview={overview}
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
        nearby={
          guide &&
          (guide.recommendations.length > 0 || guide.nearby.length > 0) ? (
            <NearbyGuide key={guide.id} guide={guide} />
          ) : undefined
        }
        actions={
          premium && verifiedOwner && !locked ? (
            <DestinationCollectionActions
              key={verifiedOwner + place.id}
              id={place.id}
              compact
              inline={inlineActions}
              animate={!fromExplore}
            >
              {canAddToItinerary && (
                <Action
                  label="Add to Itinerary"
                  displayLabel={inlineActions ? "Itinerary" : undefined}
                  variant="secondary"
                  iconPlacement={inlineActions ? "top" : undefined}
                  trailingIcon={
                    fontScale < 1.3 && width >= 355 ? "trips" : undefined
                  }
                  style={
                    inlineActions
                      ? { flex: 1, paddingHorizontal: spacing.sm }
                      : { alignItems: "stretch" }
                  }
                  onPress={() =>
                    router.push({
                      pathname: "/trip-add-place",
                      params: {
                        id: place.id,
                        trip: params.trip,
                        day: params.day,
                        source: params.source,
                      },
                    })
                  }
                />
              )}
              {startUnlocking}
            </DestinationCollectionActions>
          ) : (
            startUnlocking
          )
        }
      />
      {unlockInfo && (
        <InfoDialog
          title="In-app navigation"
          icon="navigation"
          message="Navigation and destination check-ins are coming soon. Visit a destination to add it to your Portfolio once check-ins are available."
          onClose={() => setUnlockInfo(false)}
        />
      )}
    </>
  );
}

function ArrangeDestinationTrip({ facts }: { facts?: Record<string, string> }) {
  const { colors, typography } = useAppTheme();
  const [failed, setFailed] = useState(false);
  const phone = facts?.contact_phone?.trim() || "";
  const phoneLink =
    /^\+?[0-9 ()-]{7,30}$/.test(phone) && phone.replace(/\D/g, "").length >= 7
      ? "tel:" + phone.replace(/[^+0-9]/g, "")
      : "";
  const raw = facts?.booking_url ?? "";
  let booking = "";
  if (URL.canParse(raw)) {
    const url = new URL(raw);
    if (url.protocol === "https:" && !url.username && !url.password)
      booking = url.href;
  }
  if (!phoneLink && !booking) return null;
  const open = (url: string) => {
    setFailed(false);
    void Linking.openURL(url).catch(() => setFailed(true));
  };
  return (
    <View style={{ gap: spacing.sm }}>
      <EditorialTitle size="card" accessibilityRole="header">
        Arrange a trip
      </EditorialTitle>
      {!!phoneLink && (
        <Action
          label={"Call " + phone}
          variant="secondary"
          onPress={() => open(phoneLink)}
        />
      )}
      {!!booking && (
        <Action
          label="Open booking"
          variant="secondary"
          trailingIcon="external"
          onPress={() => open(booking)}
        />
      )}
      {failed && (
        <Text
          accessibilityRole="alert"
          style={{ ...typography.caption, color: colors.danger }}
        >
          Couldn’t open the contact. Try again.
        </Text>
      )}
    </View>
  );
}
