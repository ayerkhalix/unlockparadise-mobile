import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  BackHandler,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type FlatListProps,
} from "react-native";
import { FlatList, Pressable } from "react-native-gesture-handler";
import { Stack, useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  SnapSheet,
  type SheetControl,
  type SheetScroll,
} from "@/components/snap-sheet";
import { PublicPhoto, ProtectedPhoto } from "@/components/public-photo";
import { sheetStops } from "@/components/sheet-geometry";
import { EditorialTitle } from "@/components/editorial-title";
import { RoundAction } from "@/components/round-action";
import { PhotoShade } from "@/components/photo-shade";
import { Icon } from "@/components/icon";
import {
  brand,
  guideSurface,
  motion,
  radius,
  spacing,
  useAppTheme,
} from "@/theme";
import { config } from "@/lib/api/config";
import { destinationSharePayload } from "@/lib/destination-share";
import {
  galleryPhotoId,
  useGalleryMedia,
  usePublicGalleryPreload,
} from "./gallery-media";
import { GalleryViewer } from "./gallery-viewer";

const fadeIn = FadeIn.duration(motion.reveal).reduceMotion(ReduceMotion.System);
const previewViewability = { itemVisiblePercentThreshold: 60 };

function GuideTab({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { scheme, typography } = useAppTheme();
  const { accent, muted } = guideSurface[scheme];
  const active = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    active.set(
      withTiming(selected ? 1 : 0, {
        duration: motion.reveal,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [active, selected]);
  const indicator = useAnimatedStyle(() => ({
    opacity: active.get(),
    transform: [{ scaleX: 0.7 + active.get() * 0.3 }],
  }));
  return (
    <Pressable
      accessibilityRole="tab"
      aria-selected={selected}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        justifyContent: "center",
        paddingBottom: 2,
        flexShrink: 1,
        opacity: pressed ? 0.67 : 1,
      })}
    >
      <Text style={{ ...typography.label, color: selected ? accent : muted }}>
        {label}
      </Text>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 2,
            backgroundColor: accent,
          },
          indicator,
        ]}
      />
    </Pressable>
  );
}

export function DestinationExperience({
  id,
  title,
  context,
  photos,
  galleryLabel,
  accountMedia,
  fromNonPremiumGuide,
  locked,
  overview,
  directions,
  reviews,
  nearby,
  initialReviews = false,
  actions,
}: {
  id: string;
  title: string;
  context: string;
  photos: { source: string; x?: number; y?: number; alt?: string }[];
  galleryLabel?: string | null;
  accountMedia: boolean;
  fromNonPremiumGuide: boolean;
  locked: boolean;
  overview: ReactNode;
  directions?: ReactNode;
  reviews?: (scroll: SheetScroll) => ReactNode;
  nearby?: ReactNode;
  initialReviews?: boolean;
  actions?: ReactNode;
}) {
  const router = useRouter();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { colors, scheme, typography } = useAppTheme();
  const surface = guideSurface[scheme];
  const sheet = useRef<SheetControl>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [paintedHero, setPaintedHero] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const visiblePhoto = Math.min(photoIndex, Math.max(0, photos.length - 1));
  const photoBecameVisible = useCallback<
    NonNullable<
      FlatListProps<(typeof photos)[number]>["onViewableItemsChanged"]
    >
  >(({ viewableItems }) => {
    const index = viewableItems[0]?.index;
    if (index != null) setPhotoIndex(index);
  }, []);
  const [section, setSection] = useState(
    initialReviews ? "Reviews" : "Overview",
  );
  const [shareError, setShareError] = useState(false);
  const [footerHeight, setFooterHeight] = useState(actions ? 80 : 0);
  const bottomClearance = actions ? footerHeight : insets.bottom;
  const available = Math.max(0, height - bottomClearance);
  const sheetTop = insets.top + spacing.sm;
  const preferredPreviewHeight = Math.max(
    height * 0.3,
    Math.min(height * 0.35, width * 0.75),
  );
  const compactPreview = preferredPreviewHeight < 270 || fontScale >= 1.4;
  const previewHeight = Math.max(
    preferredPreviewHeight,
    sheetTop +
      spacing.xxl * 2 +
      (typography.title.lineHeight + typography.body.lineHeight) * fontScale,
  );
  const collapsedHeight = available - previewHeight;
  const [expandedTop, , heroHeight] = sheetStops(
    available,
    sheetTop,
    collapsedHeight,
    collapsedHeight,
  );
  const Photo = accountMedia ? ProtectedPhoto : PublicPhoto;
  const canOpenGallery = !locked && galleryLabel !== null && photos.length > 0;
  const previewImageWidth = Math.max(
    width * (canOpenGallery ? 1.5 : 1),
    heroHeight,
  );
  const prepared = useGalleryMedia(
    photos,
    previewImageWidth,
    true,
    accountMedia && !locked,
    width * 1.5,
    fullscreen ? galleryIndex : visiblePhoto,
  );
  usePublicGalleryPreload(
    photos,
    previewImageWidth,
    focused && paintedHero && canOpenGallery && !accountMedia,
    true,
    fullscreen ? galleryIndex : visiblePhoto,
  );
  const showingGallery = canOpenGallery && fullscreen;
  useEffect(() => {
    if (!focused || !showingGallery) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        setFullscreen(false);
        return true;
      },
    );
    return () => subscription.remove();
  }, [focused, showingGallery]);
  const tabs = [
    "Overview",
    ...(directions ? ["Getting there"] : []),
    ...(reviews ? ["Reviews"] : []),
    ...(nearby ? ["Nearby"] : []),
  ];
  const activeSection = tabs.includes(section) ? section : "Overview";
  const canShowReviews = Boolean(reviews);
  useEffect(() => {
    if (initialReviews && canShowReviews) sheet.current?.snapTo(0);
  }, [canShowReviews, initialReviews]);
  const showSection = (tab: string) => {
    setSection(tab);
    sheet.current?.snapTo(0);
  };
  const openPhotos = (index: number) => {
    if (!canOpenGallery) return;
    setGalleryIndex(index);
    setFullscreen(true);
  };
  const galleryCount = canOpenGallery && (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        galleryLabel && galleryLabel !== "Gallery"
          ? "Open " + galleryLabel
          : "Open fullscreen photos"
      }
      onPress={() => openPhotos(visiblePhoto)}
      style={{
        minWidth: 48,
        minHeight: 48,
        alignSelf: "flex-end",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: radius.pill,
        paddingHorizontal: spacing.sm,
        backgroundColor: "rgba(5,31,38,0.5)",
      }}
    >
      <Text style={{ ...typography.label, color: "#ffffff" }}>
        {visiblePhoto + 1} / {photos.length}
      </Text>
    </Pressable>
  );
  const heroActions = (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        top: insets.top + spacing.sm,
        left: spacing.page,
        right: spacing.page,
        flexDirection: "row",
        justifyContent: "space-between",
      }}
    >
      <RoundAction
        icon="back"
        label="Back to exploring"
        color={brand.photoPanel}
        style={{ backgroundColor: "rgba(5,31,38,0.5)" }}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/destinations")
        }
      />
      <View
        pointerEvents="box-none"
        style={{ flexDirection: "row", gap: spacing.sm }}
      >
        {compactPreview && galleryCount}
        <RoundAction
          icon="share"
          label="Share destination"
          color={brand.photoPanel}
          style={{ backgroundColor: "rgba(5,31,38,0.5)" }}
          onPress={async () => {
            setShareError(false);
            try {
              await Share.share(
                destinationSharePayload(config.apiBaseUrl, id, Platform.OS),
              );
            } catch {
              setShareError(true);
            }
          }}
        />
      </View>
    </View>
  );
  if (locked) {
    const coverHeight = Math.min(
      460,
      height * (fontScale >= 1.3 || height < 640 ? 0.37 : 0.54),
    );
    return (
      <View style={{ flex: 1, backgroundColor: surface.paper }}>
        {focused && <StatusBar style="light" />}
        <View
          style={{
            height: coverHeight,
            backgroundColor: brand.mapWater,
            overflow: "hidden",
          }}
        >
          {photos[0] && (
            <PublicPhoto
              {...photos[0]}
              label={title}
              width={width}
              aspectRatio={width / coverHeight}
              priority="high"
            />
          )}
          <PhotoShade />
          {heroActions}
        </View>
        <ScrollView
          contentInsetAdjustmentBehavior="never"
          style={{
            flex: 1,
            marginTop: -spacing.page,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
            backgroundColor: surface.paper,
          }}
          contentContainerStyle={{
            padding: spacing.page,
            paddingBottom: Math.max(insets.bottom, spacing.page),
            gap: spacing.md,
            width: "100%",
            maxWidth: 600,
            alignSelf: "center",
          }}
        >
          <View style={{ gap: spacing.xs }}>
            <EditorialTitle
              size="display"
              color={surface.ink}
              accessibilityRole="header"
            >
              {title}
            </EditorialTitle>
            {!!context && (
              <Text style={{ ...typography.label, color: surface.muted }}>
                {context}
              </Text>
            )}
          </View>
          {overview}
          {shareError && (
            <Text
              accessibilityRole="alert"
              style={{ ...typography.body, color: surface.danger }}
            >
              Sharing couldn’t open. Try again.
            </Text>
          )}
        </ScrollView>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ gestureEnabled: !showingGallery }} />
      {focused && <StatusBar style="light" />}
      <View
        style={{ flex: 1 }}
        accessibilityElementsHidden={showingGallery}
        importantForAccessibility={
          showingGallery ? "no-hide-descendants" : "auto"
        }
      >
        <View style={{ height: heroHeight, backgroundColor: brand.mapWater }}>
          {photos.length ? (
            <FlatList
              key={width}
              data={photos}
              horizontal
              pagingEnabled
              directionalLockEnabled
              initialNumToRender={1}
              maxToRenderPerBatch={2}
              windowSize={3}
              removeClippedSubviews={false}
              initialScrollIndex={visiblePhoto || undefined}
              getItemLayout={(_, index) => ({
                length: width,
                offset: width * index,
                index,
              })}
              showsHorizontalScrollIndicator={false}
              keyExtractor={(photo) => photo.source}
              onViewableItemsChanged={photoBecameVisible}
              viewabilityConfig={previewViewability}
              renderItem={({ item, index }) => (
                <Pressable
                  onPress={() => openPhotos(index)}
                  disabled={galleryLabel === null}
                  accessibilityRole={galleryLabel === null ? "image" : "button"}
                  accessibilityLabel={
                    galleryLabel === null
                      ? (item.alt ?? title)
                      : `Open ${title} photo gallery, photo ${index + 1} of ${photos.length}`
                  }
                  style={{ width, height: heroHeight }}
                >
                  {Math.abs(index - visiblePhoto) <= 1 && (
                    <Photo
                      {...item}
                      fromNonPremiumGuide={fromNonPremiumGuide}
                      label={item.alt || title}
                      width={previewImageWidth}
                      aspectRatio={width / Math.max(1, heroHeight)}
                      fullDetail
                      priority={index === visiblePhoto ? "high" : "normal"}
                      placeholder="hero"
                      onDisplay={
                        index === visiblePhoto && !paintedHero
                          ? () => setPaintedHero(true)
                          : undefined
                      }
                      preparing={prepared.pending}
                      preparedLocation={
                        prepared.locations?.[galleryPhotoId(item.source) ?? ""]
                      }
                    />
                  )}
                </Pressable>
              )}
            />
          ) : (
            <View
              accessible
              accessibilityLabel="No cover photo"
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="photos" color={brand.photoPanel} size={40} />
            </View>
          )}
          <PhotoShade />
          {heroActions}
          <View
            pointerEvents="box-none"
            style={{
              position: "absolute",
              left: spacing.page,
              right: spacing.page,
              bottom: compactPreview ? spacing.lg : spacing.xl,
              gap: spacing.sm,
            }}
          >
            {!compactPreview && galleryCount}
            <EditorialTitle
              size="display"
              color="#ffffff"
              accessibilityRole="header"
            >
              {title}
            </EditorialTitle>
            {!!context && (
              <Text style={{ ...typography.body, color: "#ffffff" }}>
                {context}
              </Text>
            )}
            {shareError && (
              <Text
                accessibilityRole="alert"
                style={{ ...typography.body, color: "#ffffff" }}
              >
                Sharing couldn’t open. Try again.
              </Text>
            )}
            {photos.length > 1 && (
              <View
                accessible
                accessibilityLabel={`Photo ${photoIndex + 1} of ${photos.length}`}
                style={{ flexDirection: "row", gap: spacing.xs }}
              >
                {photos.slice(0, 8).map((photo, index) => (
                  <View
                    key={photo.source}
                    style={{
                      height: 4,
                      width: index === photoIndex ? 22 : 8,
                      borderRadius: 2,
                      backgroundColor:
                        index === photoIndex
                          ? "#ffffff"
                          : "rgba(255,255,255,0.4)",
                    }}
                  />
                ))}
              </View>
            )}
          </View>
        </View>
        <SnapSheet
          ref={sheet}
          height={available}
          top={sheetTop}
          collapsed={collapsedHeight}
          middle={available - (expandedTop + heroHeight) / 2}
          initial={2}
          label="Destination information sheet"
          handleColor={surface.muted}
          scrollKey={activeSection}
          dragFromContent={activeSection !== "Getting there"}
          renderScroll={activeSection === "Reviews" ? reviews : undefined}
          header={
            <View
              accessibilityRole="tablist"
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                paddingHorizontal: spacing.page,
                columnGap: spacing.md,
                borderBottomWidth: 1,
                borderColor: surface.line,
              }}
            >
              {tabs.map((tab) => (
                <GuideTab
                  key={tab}
                  label={tab}
                  selected={activeSection === tab}
                  onPress={() => showSection(tab)}
                />
              ))}
            </View>
          }
        >
          <Animated.View
            key={activeSection}
            entering={fadeIn}
            style={{ padding: spacing.page, gap: spacing.lg }}
          >
            {activeSection === "Overview" && overview}
            {activeSection === "Getting there" && directions}
            {activeSection === "Nearby" && nearby}
          </Animated.View>
        </SnapSheet>
        {!!actions && (
          <View
            onLayout={(event) =>
              setFooterHeight(event.nativeEvent.layout.height)
            }
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              paddingTop: spacing.sm,
              paddingBottom: Math.max(insets.bottom, spacing.md),
              paddingHorizontal: spacing.page,
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderColor: colors.line,
            }}
          >
            {actions}
          </View>
        )}
      </View>
      {focused && showingGallery && (
        <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
          <GalleryViewer
            key={id + (accountMedia ? "-account" : "-public")}
            photos={photos}
            title={title}
            index={Math.min(galleryIndex, photos.length - 1)}
            onPage={setGalleryIndex}
            protectedMedia={accountMedia}
            prepared={
              accountMedia
                ? {
                    pending: prepared.pending,
                    locations: prepared.fullscreen,
                  }
                : undefined
            }
            fromNonPremiumGuide={fromNonPremiumGuide}
            focused={showingGallery}
            onClose={() => setFullscreen(false)}
          />
        </View>
      )}
    </View>
  );
}
