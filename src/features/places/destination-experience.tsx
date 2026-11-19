import { useRef, useState, type ReactNode } from "react";
import {
  FlatList,
  Pressable,
  Share,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SnapSheet, type SheetControl } from "@/components/snap-sheet";
import { PublicPhoto, ProtectedPhoto } from "@/components/public-photo";
import { EditorialTitle } from "@/components/editorial-title";
import { RoundAction } from "@/components/round-action";
import { PhotoShade } from "@/components/photo-shade";
import { brand, guideSurface, motion, spacing, useAppTheme } from "@/theme";
import { config } from "@/lib/api/config";

const fadeIn = FadeIn.duration(motion.reveal).reduceMotion(ReduceMotion.System);

export function DestinationExperience({
  id,
  title,
  context,
  photos,
  accountMedia,
  fromNonPremiumGuide,
  locked,
  overview,
  directions,
  tips,
  reviews,
  actions,
}: {
  id: string;
  title: string;
  context: string;
  photos: { source: string; x?: number; y?: number }[];
  accountMedia: boolean;
  fromNonPremiumGuide: boolean;
  locked: boolean;
  overview: ReactNode;
  directions?: ReactNode;
  tips?: ReactNode;
  reviews?: () => void;
  actions?: ReactNode;
}) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { colors, scheme, typography } = useAppTheme();
  const surface = guideSurface[scheme];
  const sheet = useRef<SheetControl>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [section, setSection] = useState("Overview");
  const [shareError, setShareError] = useState(false);
  const [footerHeight, setFooterHeight] = useState(actions ? 80 : 0);
  const available = Math.max(320, height - footerHeight);
  const heroHeight = available * 0.81;
  const Photo = accountMedia ? ProtectedPhoto : PublicPhoto;
  const tabs = [
    "Overview",
    ...(directions ? ["Getting there"] : []),
    ...(tips ? ["Tips"] : []),
    ...(reviews ? ["Reviews"] : []),
  ];
  const activeSection = tabs.includes(section) ? section : "Overview";
  const showSection = (tab: string) => {
    setSection(tab);
    sheet.current?.snapTo(0);
  };
  const openPhotos = () => {
    if (!locked && photos.length)
      router.push({
        pathname: "/gallery/[id]",
        params: { id, photo: String(photoIndex) },
      });
  };
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {focused && <StatusBar style="light" />}
      <View style={{ height: heroHeight, backgroundColor: brand.mapWater }}>
        {photos.length ? (
          <FlatList
            key={width}
            data={photos}
            horizontal
            pagingEnabled
            initialNumToRender={2}
            maxToRenderPerBatch={2}
            windowSize={3}
            initialScrollIndex={Math.min(photoIndex, photos.length - 1)}
            getItemLayout={(_, index) => ({
              length: width,
              offset: width * index,
              index,
            })}
            showsHorizontalScrollIndicator={false}
            keyExtractor={(photo) => photo.source}
            onMomentumScrollEnd={({ nativeEvent }) =>
              setPhotoIndex(
                Math.max(
                  0,
                  Math.min(
                    photos.length - 1,
                    Math.round(nativeEvent.contentOffset.x / width),
                  ),
                ),
              )
            }
            renderItem={({ item, index }) => (
              <Pressable
                onPress={openPhotos}
                disabled={locked}
                accessibilityRole="button"
                accessibilityLabel={`Open ${title} photo gallery, photo ${index + 1} of ${photos.length}`}
                style={{ width, height: heroHeight }}
              >
                <Photo
                  {...item}
                  fromNonPremiumGuide={fromNonPremiumGuide}
                  label={title}
                  width={width}
                  aspectRatio={width / heroHeight}
                />
              </Pressable>
            )}
          />
        ) : (
          <Text
            style={{
              ...typography.body,
              color: "#ffffff",
              padding: spacing.page,
              paddingTop: height * 0.25,
            }}
          >
            Photo unavailable
          </Text>
        )}
        <PhotoShade />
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
            color="#ffffff"
            style={{ backgroundColor: "rgba(5,31,38,0.5)" }}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
          />
          <RoundAction
            icon="share"
            label="Share destination"
            color="#ffffff"
            style={{ backgroundColor: "rgba(5,31,38,0.5)" }}
            onPress={() => {
              setShareError(false);
              void Share.share({
                message: `${title}\n${config.apiBaseUrl}/place/${id}/`,
              }).catch(() => setShareError(true));
            }}
          />
        </View>
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            left: spacing.page,
            right: spacing.page,
            bottom: spacing.xl,
            gap: spacing.sm,
          }}
        >
          {!locked && photos.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open fullscreen photos"
              onPress={openPhotos}
              style={{
                minHeight: 48,
                alignSelf: "flex-end",
                justifyContent: "center",
              }}
            >
              <Text style={{ ...typography.label, color: "#ffffff" }}>
                {photoIndex + 1} / {photos.length}
              </Text>
            </Pressable>
          )}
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
        top={insets.top + spacing.sm}
        collapsed={fontScale >= 1.4 ? available * 0.42 : available * 0.19}
        middle={available * 0.58}
        initial={height < 650 || fontScale >= 1.4 ? 1 : 2}
        label="Destination information sheet"
        handleColor={surface.muted}
        header={
          <View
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
              <Pressable
                key={tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeSection === tab }}
                onPress={() => {
                  if (tab === "Reviews") {
                    reviews?.();
                    return;
                  }
                  showSection(tab);
                }}
                style={{
                  minHeight: 48,
                  justifyContent: "center",
                  borderBottomWidth: 2,
                  borderBottomColor:
                    activeSection === tab ? surface.accent : "transparent",
                  flexShrink: 1,
                }}
              >
                <Text
                  style={{
                    ...typography.label,
                    color:
                      activeSection === tab ? surface.accent : surface.muted,
                  }}
                >
                  {tab}
                </Text>
              </Pressable>
            ))}
          </View>
        }
      >
        <Animated.View
          key={activeSection}
          entering={fadeIn}
          style={{ padding: spacing.page, gap: spacing.lg }}
        >
          {activeSection === "Getting there"
            ? directions
            : activeSection === "Tips"
              ? tips
              : overview}
        </Animated.View>
      </SnapSheet>
      {!!actions && (
        <View
          onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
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
  );
}
