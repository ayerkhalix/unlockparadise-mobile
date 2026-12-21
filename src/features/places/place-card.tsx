import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  View,
  type FlatListProps,
} from "react-native";
import { Pressable } from "react-native-gesture-handler";
import { useReducedMotion } from "react-native-reanimated";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon, type IconName } from "@/components/icon";
import { ProtectedPhoto, PublicPhoto } from "@/components/public-photo";
import { mediaPhotos, publicPhotos, type PlaceSummary } from "@/lib/api/places";
import { guideText } from "@/lib/media/guide-text";
import { legDuration } from "./journey";
import { ExplorerPlusBadge } from "@/components/explorer-plus-badge";
import { transportIcon } from "./travel-icons";
import { brand, radius, spacing, useAppTheme } from "@/theme";
import {
  galleryPhotoId,
  useGalleryMedia,
  usePublicGalleryPreload,
} from "./gallery-media";

const viewabilityConfig = { itemVisiblePercentThreshold: 60 };

export function PlaceCard({
  place,
  width,
  onPress,
  actions,
  accountMedia = false,
  coverBatch,
  restricted = false,
  compact = false,
  prioritizeCover = false,
  preloadGallery = false,
  onGalleryIntent,
  aspectRatio,
}: {
  place: PlaceSummary;
  width: number;
  onPress: () => void;
  actions?: ReactNode;
  accountMedia?: boolean;
  coverBatch?: readonly { source: string }[];
  restricted?: boolean;
  compact?: boolean;
  prioritizeCover?: boolean;
  preloadGallery?: boolean;
  onGalleryIntent?: () => void;
  aspectRatio: number;
}) {
  const { colors, typography } = useAppTheme();
  const [page, setPage] = useState(0);
  const [displayedCover, setDisplayedCover] = useState<string>();
  const reduceMotion = useReducedMotion();
  const title = restricted
    ? "Explorer+"
    : guideText(place.title) || place.title;
  const { photos, protectedMedia } = useMemo(() => {
    const authorized =
      accountMedia && Platform.OS !== "web" ? mediaPhotos(place) : [];
    return {
      photos: authorized.length ? authorized : publicPhotos(place),
      protectedMedia: authorized.length > 0,
    };
  }, [accountMedia, place]);
  const Photo = protectedMedia ? ProtectedPhoto : PublicPhoto;
  const photoIndex = Math.min(page, Math.max(0, photos.length - 1));
  const firstSource = photos[0]?.source;
  const hasDisplayed = firstSource != null && displayedCover === firstSource;
  // Keep the shared cover request alive while the visible card prepares its
  // next slides. Otherwise a drag can cancel the cover mid-download.
  const cover = useGalleryMedia(
    coverBatch ?? [],
    width,
    false,
    protectedMedia && !!coverBatch && photoIndex <= 1,
    undefined,
    photoIndex,
    preloadGallery || prioritizeCover,
  );
  const prepareSlides = (preloadGallery && photos.length > 1) || photoIndex > 0;
  usePublicGalleryPreload(
    photos,
    width,
    preloadGallery && !restricted && !protectedMedia && Platform.OS !== "ios",
    false,
    photoIndex,
  );
  const prepared = useGalleryMedia(
    photos,
    width,
    false,
    protectedMedia && prepareSlides,
    undefined,
    photoIndex,
    preloadGallery || !onGalleryIntent,
  );
  const gallery = useRef<FlatList<(typeof photos)[number]>>(null);
  const onViewableItemsChanged = useCallback<
    NonNullable<
      FlatListProps<(typeof photos)[number]>["onViewableItemsChanged"]
    >
  >(({ viewableItems }) => {
    const index = viewableItems[0]?.index;
    if (index != null) setPage(index);
  }, []);

  function changePhoto(direction: number) {
    onGalleryIntent?.();
    gallery.current?.scrollToIndex({
      index: (photoIndex + direction + photos.length) % photos.length,
      animated: !reduceMotion,
    });
  }

  const renderPhoto = (photo: (typeof photos)[number], index: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${title}`}
      accessible={!restricted}
      accessibilityElementsHidden={restricted}
      importantForAccessibility={restricted ? "no-hide-descendants" : "auto"}
      onPress={onPress}
      style={({ pressed }) => ({
        width,
        height: width / aspectRatio,
        opacity: pressed ? 0.85 : 1,
        backgroundColor: colors.raised,
      })}
    >
      {(index === photoIndex ||
        (Platform.OS === "ios" && preloadGallery && index === photoIndex + 2) ||
        ((preloadGallery || (!onGalleryIntent && hasDisplayed)) &&
          Math.abs(index - photoIndex) === 1)) && (
        <Photo
          {...photo}
          fromNonPremiumGuide={protectedMedia && !place.vip_content}
          label={title}
          width={width}
          placeholder={
            index === photoIndex && (preloadGallery || prioritizeCover)
              ? "hero"
              : undefined
          }
          preparing={prepared.pending || (index === 0 && cover.pending)}
          preparedLocation={
            (index === 0
              ? cover.locations?.[galleryPhotoId(photo.source) ?? ""]
              : undefined) ??
            prepared.locations?.[galleryPhotoId(photo.source) ?? ""]
          }
          aspectRatio={aspectRatio}
          priority={
            index === photoIndex ? (prioritizeCover ? "high" : "normal") : "low"
          }
          onDisplay={
            index === photoIndex && !hasDisplayed
              ? () => setDisplayedCover(firstSource)
              : undefined
          }
        />
      )}
    </Pressable>
  );
  const context = [
    place.place_areas[0]?.areas.name,
    place.place_categories[0]?.categories.name,
  ]
    .filter(Boolean)
    .join(" · ");
  const travelFacts = [
    {
      icon: "clock",
      text:
        place.travel_minutes == null
          ? ""
          : `${legDuration(place.travel_minutes)} travel`,
    },
    ...place.accessibility.map((text) => ({ icon: transportIcon(text), text })),
  ] satisfies { icon: IconName; text: string }[];
  return (
    <View
      style={{
        borderRadius: radius.sheet,
        borderCurve: "continuous",
        overflow: "hidden",
        backgroundColor: colors.surface,
      }}
    >
      {photos.length > 0 && (
        <View style={{ height: width / aspectRatio }}>
          {photos.length > 1 ? (
            <FlatList
              key={width}
              ref={gallery}
              data={photos}
              renderItem={({ item, index }) => renderPhoto(item, index)}
              keyExtractor={(_, index) => String(index)}
              getItemLayout={(_, index) => ({
                length: width,
                offset: width * index,
                index,
              })}
              initialScrollIndex={photoIndex}
              initialNumToRender={1}
              windowSize={Platform.OS === "ios" && preloadGallery ? 5 : 3}
              maxToRenderPerBatch={2}
              onScrollBeginDrag={onGalleryIntent}
              horizontal
              pagingEnabled
              directionalLockEnabled
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
              onViewableItemsChanged={onViewableItemsChanged}
              viewabilityConfig={viewabilityConfig}
            />
          ) : (
            renderPhoto(photos[0], 0)
          )}
          {photos.length > 1 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Change photo, ${photoIndex + 1} of ${photos.length}`}
              accessibilityActions={[
                { name: "increment", label: "Next photo" },
                { name: "decrement", label: "Previous photo" },
              ]}
              onAccessibilityAction={({ nativeEvent }) =>
                changePhoto(nativeEvent.actionName === "decrement" ? -1 : 1)
              }
              onPress={() => changePhoto(1)}
              style={({ pressed }) => ({
                position: "absolute",
                right: spacing.sm,
                bottom: spacing.sm,
                minHeight: 44,
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.xs,
                paddingHorizontal: spacing.md,
                borderRadius: radius.pill,
                backgroundColor: `${brand.photoInk}DD`,
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <Icon name="photos" size={16} color={brand.photoPanel} />
              <Text
                style={{
                  ...typography.captionStrong,
                  color: brand.photoPanel,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {photoIndex + 1} / {photos.length}
              </Text>
            </Pressable>
          )}
        </View>
      )}
      <View
        style={{
          padding: compact ? spacing.sm : spacing.md,
          gap: compact ? spacing.sm : spacing.md,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            restricted
              ? "Preview locked Explorer+ destination"
              : `View ${title}`
          }
          onPress={onPress}
          style={({ pressed }) => ({
            flexDirection: "row",
            flexWrap: restricted ? "wrap" : undefined,
            alignItems: "center",
            gap: spacing.sm,
            opacity: pressed ? 0.72 : 1,
          })}
        >
          {!photos.length && (
            <View
              style={{
                borderRadius: radius.control,
                padding: spacing.sm,
                backgroundColor: colors.raised,
              }}
            >
              <Icon name="pin" size={22} color={colors.accent} />
            </View>
          )}
          <View style={{ flex: 1, gap: spacing.xs }}>
            {!!context && (
              <Text style={{ ...typography.caption, color: colors.muted }}>
                {context}
              </Text>
            )}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.xs,
              }}
            >
              {restricted && <ExplorerPlusBadge />}
              {!restricted && (
                <EditorialTitle
                  size={compact ? "card" : "section"}
                  style={{ flexShrink: 1 }}
                >
                  {title}
                </EditorialTitle>
              )}
            </View>
          </View>
          {restricted ? (
            <View
              style={{
                minHeight: 48,
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.xs,
                paddingHorizontal: spacing.md,
                backgroundColor: colors.raised,
                borderRadius: radius.pill,
              }}
            >
              <Text style={{ ...typography.labelStrong, color: colors.accent }}>
                Preview
              </Text>
              <Icon name="chevron" size={16} color={colors.accent} />
            </View>
          ) : (
            <View
              style={{
                width: 44,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: radius.pill,
                backgroundColor: colors.raised,
              }}
            >
              <Icon name="arrow" color={colors.accent} size={19} />
            </View>
          )}
        </Pressable>
        {travelFacts.some(({ text }) => text) && (
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: spacing.md,
              rowGap: spacing.xs,
            }}
          >
            {travelFacts
              .filter(({ text }) => text)
              .map(({ icon, text }) => (
                <View
                  key={text}
                  accessible
                  accessibilityLabel={text}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing.xs,
                    maxWidth: "100%",
                  }}
                >
                  <Icon name={icon} size={16} color={colors.muted} />
                  {icon === "clock" && (
                    <Text
                      style={{
                        ...typography.caption,
                        ...(compact
                          ? {
                              fontFamily: typography.label.fontFamily,
                              fontWeight: typography.label.fontWeight,
                            }
                          : undefined),
                        color: colors.muted,
                        flexShrink: 1,
                      }}
                    >
                      {text}
                    </Text>
                  )}
                </View>
              ))}
          </View>
        )}
        {actions}
      </View>
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: radius.sheet,
            borderWidth: 1,
            borderColor: colors.line,
          },
        ]}
      />
    </View>
  );
}
