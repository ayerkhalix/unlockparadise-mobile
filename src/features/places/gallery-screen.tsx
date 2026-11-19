import { useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProtectedPhoto, PublicPhoto } from "@/components/public-photo";
import { Action } from "@/components/action";
import { StatusPanel } from "@/components/status-panel";
import { mediaPhotos, publicPhotos } from "@/lib/api/places";
import { useAccount } from "@/lib/query/provider";
import { usePlaceDetail, usePublicSummary } from "./queries";
import { spacing, typography, useAppTheme } from "@/theme";

const resetSpring = {
  stiffness: 300,
  damping: 30,
  overshootClamping: true,
  reduceMotion: ReduceMotion.System,
};

function ZoomPhoto({
  source,
  label,
  width,
  height,
  onSwipe,
  protectedMedia,
  fromNonPremiumGuide,
}: {
  source: string;
  label: string;
  width: number;
  height: number;
  onSwipe: (direction: number) => void;
  protectedMedia: boolean;
  fromNonPremiumGuide: boolean;
}) {
  const Photo = protectedMedia ? ProtectedPhoto : PublicPhoto;
  const { colors } = useAppTheme();
  const [frameHeight, setFrameHeight] = useState(height);
  const scale = useSharedValue(1);
  const initialScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const initialX = useSharedValue(0);
  const initialY = useSharedValue(0);
  const anchorX = useSharedValue(0);
  const anchorY = useSharedValue(0);
  const pinch = Gesture.Pinch()
    .onStart((event) => {
      cancelAnimation(scale);
      cancelAnimation(x);
      cancelAnimation(y);
      initialScale.set(scale.get());
      initialX.set(x.get());
      initialY.set(y.get());
      anchorX.set(event.focalX - width / 2);
      anchorY.set(event.focalY - frameHeight / 2);
    })
    .onUpdate((event) => {
      const nextScale = Math.max(
        1,
        Math.min(4, initialScale.get() * event.scale),
      );
      scale.set(nextScale);
      const boundX = (width * (nextScale - 1)) / 2;
      const boundY = (frameHeight * (nextScale - 1)) / 2;
      const ratio = nextScale / initialScale.get();
      const nextX =
        event.focalX - width / 2 - (anchorX.get() - initialX.get()) * ratio;
      const nextY =
        event.focalY -
        frameHeight / 2 -
        (anchorY.get() - initialY.get()) * ratio;
      x.set(Math.max(-boundX, Math.min(boundX, nextX)));
      y.set(Math.max(-boundY, Math.min(boundY, nextY)));
    })
    .onEnd(() => {
      if (scale.get() < 1.05) {
        scale.set(withSpring(1, resetSpring));
        x.set(withSpring(0, resetSpring));
        y.set(withSpring(0, resetSpring));
      }
    });
  const pan = Gesture.Pan()
    .maxPointers(1)
    .onStart(() => {
      startX.set(x.get());
      startY.set(y.get());
    })
    .onUpdate((event) => {
      if (scale.get() <= 1) return;
      const boundX = (width * (scale.get() - 1)) / 2;
      const boundY = (frameHeight * (scale.get() - 1)) / 2;
      x.set(
        Math.max(-boundX, Math.min(boundX, startX.get() + event.translationX)),
      );
      y.set(
        Math.max(-boundY, Math.min(boundY, startY.get() + event.translationY)),
      );
    })
    .onEnd((event) => {
      const travel = event.translationX + event.velocityX * 0.08;
      if (
        scale.get() <= 1 &&
        Math.abs(travel) > 64 &&
        Math.abs(event.translationX) > 16 &&
        Math.abs(event.translationX) > Math.abs(event.translationY)
      )
        scheduleOnRN(onSwipe, travel < 0 ? 1 : -1);
    });
  const transform = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: y.get() },
      { scale: scale.get() },
    ],
  }));
  return (
    <View style={{ flex: 1, gap: spacing.sm }}>
      <GestureDetector gesture={Gesture.Simultaneous(pinch, pan)}>
        <View
          style={{ flex: 1, overflow: "hidden", justifyContent: "center" }}
          onLayout={({ nativeEvent }) =>
            setFrameHeight(Math.max(1, nativeEvent.layout.height))
          }
        >
          <Animated.View style={[{ width, height: frameHeight }, transform]}>
            <Photo
              source={source}
              label={label}
              width={width * 2}
              fromNonPremiumGuide={fromNonPremiumGuide}
              aspectRatio={width / frameHeight}
              fit="contain"
              style={{ backgroundColor: colors.background }}
            />
          </Animated.View>
        </View>
      </GestureDetector>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: spacing.sm,
        }}
      >
        <Action
          label="Zoom in"
          variant="quiet"
          onPress={() => {
            scale.set(withSpring(Math.min(4, scale.get() + 0.5), resetSpring));
          }}
        />
        <Action
          label="Fit photo"
          variant="quiet"
          onPress={() => {
            scale.set(withSpring(1, resetSpring));
            x.set(withSpring(0, resetSpring));
            y.set(withSpring(0, resetSpring));
          }}
        />
      </View>
    </View>
  );
}

export function GalleryScreen() {
  const params = useLocalSearchParams<{ id: string; photo?: string }>();
  const id =
    typeof params.id === "string" && /^[a-zA-Z0-9-]{1,120}$/.test(params.id)
      ? params.id
      : "";
  const { verifiedOwner, premium } = useAccount();
  const summary = usePublicSummary(id);
  const detail = usePlaceDetail(id, Boolean(summary.data?.vip_content));
  const guide =
    verifiedOwner && !detail.isError ? detail.data?.data : undefined;
  const protectedMedia = Boolean(guide && (!guide.vip_content || premium));
  const place = protectedMedia
    ? guide
    : summary.data?.vip_content === false
      ? summary.data
      : undefined;
  const photos =
    guide && protectedMedia
      ? mediaPhotos(guide)
      : place
        ? publicPhotos(place)
        : [];
  const [page, setPage] = useState(() =>
    typeof params.photo === "string" && /^\d{1,4}$/.test(params.photo)
      ? Number(params.photo)
      : 0,
  );
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const index = Math.min(page, Math.max(0, photos.length - 1));
  const next = (direction: number) =>
    setPage((value) =>
      Math.max(0, Math.min(photos.length - 1, value + direction)),
    );
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        paddingBottom: Math.max(insets.bottom, spacing.md),
      }}
    >
      {photos[index] ? (
        <>
          <ZoomPhoto
            key={`${protectedMedia ? verifiedOwner : "public"}-${index}-${width}-${height}`}
            source={photos[index].source}
            label={`${place?.title}, photo ${index + 1}`}
            protectedMedia={protectedMedia}
            fromNonPremiumGuide={guide?.vip_content === false}
            width={width}
            height={Math.max(160, height - insets.top - insets.bottom - 240)}
            onSwipe={next}
          />
          <Text
            accessibilityLiveRegion="polite"
            style={{
              ...typography.caption,
              color: colors.muted,
              textAlign: "center",
            }}
          >
            Photo {index + 1} of {photos.length} · Pinch to zoom
          </Text>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: spacing.sm,
            }}
          >
            {index > 0 && (
              <Action
                label="Previous photo"
                variant="quiet"
                onPress={() => next(-1)}
              />
            )}
            {index < photos.length - 1 && (
              <Action
                label="Next photo"
                variant="quiet"
                onPress={() => next(1)}
              />
            )}
          </View>
        </>
      ) : (
        <StatusPanel
          title={detail.isFetching ? "Loading photos…" : "Photos unavailable"}
          loading={detail.isFetching}
          message="Return to the destination to keep exploring."
        />
      )}
      <View style={{ paddingHorizontal: spacing.page }}>
        <Action
          label="Close photos"
          variant="secondary"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/")
          }
        />
      </View>
    </View>
  );
}
