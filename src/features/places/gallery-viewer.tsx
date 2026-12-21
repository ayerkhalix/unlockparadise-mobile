import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  FadeIn,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProtectedPhoto, PublicPhoto } from "@/components/public-photo";
import { RoundAction } from "@/components/round-action";
import { useAccessibilityPreferences } from "@/lib/accessibility-preferences";
import { motion, radius, spacing, useAppTheme } from "@/theme";
import { galleryPhotoId, useGalleryMedia } from "./gallery-media";
import {
  clampPhotoOffset,
  galleryAxis,
  galleryRelease,
  panLimit,
} from "./gallery-geometry";

export const galleryBackdrop = "#070e15";

const settleSpring = { ...motion.sheet, reduceMotion: ReduceMotion.System };
const overlayIn = FadeIn.duration(motion.feedback).reduceMotion(
  ReduceMotion.System,
);
const overlayOut = FadeOut.duration(motion.feedback).reduceMotion(
  ReduceMotion.System,
);
const overlayBackground = "rgba(7, 14, 21, 0.72)";

export function GalleryViewer({
  photos,
  title,
  index,
  onPage,
  protectedMedia,
  fromNonPremiumGuide,
  prepared,
  focused = true,
  onClose,
}: {
  photos: readonly { source: string; alt?: string }[];
  title: string;
  index: number;
  onPage: (index: number) => void;
  protectedMedia: boolean;
  fromNonPremiumGuide: boolean;
  prepared?: { pending: boolean; locations?: Record<string, string> };
  focused?: boolean;
  onClose: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { typography } = useAppTheme();
  const { screenReader } = useAccessibilityPreferences();
  const [controls, setControls] = useState(true);
  const galleryMedia = useGalleryMedia(
    photos,
    width * 1.5,
    true,
    protectedMedia && !prepared,
    undefined,
    index,
    focused,
  );
  const delivery = prepared ?? galleryMedia;
  const loaded = useRef(new Set<string>());
  const opened = useRef<number | undefined>(undefined);
  const started = useRef(0);
  const imageSizes = useSharedValue<
    Record<string, { width: number; height: number }>
  >({});
  const indexOnUI = useSharedValue(index);
  const fittedSize = useDerivedValue(() => {
    const image = imageSizes.get()[photos[indexOnUI.get()]?.source];
    const ratio =
      image && image.width > 0 && image.height > 0
        ? image.width / image.height
        : width / height;
    const fittedWidth = Math.min(width, height * ratio);
    return { width: fittedWidth, height: fittedWidth / ratio };
  });
  const track = useSharedValue(-index * width);
  const dismissY = useSharedValue(0);
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const start = useSharedValue({ x: 0, y: 0, scale: 1, focalX: 0, focalY: 0 });
  const panOrigin = useSharedValue({ x: 0, y: 0 });
  const pinching = useSharedValue(false);
  const mode = useSharedValue<
    "idle" | "detect" | "horizontal" | "vertical" | "zoom"
  >("idle");
  const changingPage = useSharedValue(false);
  useEffect(() => {
    indexOnUI.set(index);
    track.set(-index * width);
  }, [focused, index, indexOnUI, track, width]);
  useEffect(() => {
    if (focused) return;
    cancelAnimation(dismissY);
    dismissY.set(0);
    scale.set(1);
    x.set(0);
    y.set(0);
    mode.set("idle");
    changingPage.set(false);
  }, [changingPage, dismissY, focused, mode, scale, x, y]);
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_GALLERY_TIMING !== "1") return;
    started.current = performance.now();
    console.info("[gallery-timing] prepare", photos.length);
  }, [photos.length]);
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_GALLERY_TIMING !== "1" || !focused) return;
    opened.current = performance.now();
    console.info("[gallery-timing] open", loaded.current.size, photos.length);
    if (loaded.current.size === photos.length)
      console.info("[gallery-timing] ready", 0, photos.length);
    return () => {
      opened.current = undefined;
    };
  }, [focused, photos.length]);

  function toggleControls() {
    setControls((shown) => !shown);
  }

  function movePage(target: number, velocity = 0) {
    "worklet";
    if (changingPage.get()) return;
    const next = Math.max(0, Math.min(photos.length - 1, target));
    const current = indexOnUI.get();
    if (next === current) {
      track.set(withSpring(-current * width, { ...settleSpring, velocity }));
      return;
    }
    changingPage.set(true);
    scale.set(1);
    x.set(0);
    y.set(0);
    track.set(
      withSpring(-next * width, { ...settleSpring, velocity }, (finished) => {
        if (finished) {
          indexOnUI.set(next);
          scheduleOnRN(onPage, next);
        }
        changingPage.set(false);
      }),
    );
  }

  function fitPhoto() {
    "worklet";
    scale.set(withSpring(1, settleSpring));
    x.set(withSpring(0, settleSpring));
    y.set(withSpring(0, settleSpring));
  }

  function toggleZoom(tapX: number, tapY: number) {
    "worklet";
    if (changingPage.get() || dismissY.get() > 0) return;
    if (scale.get() > 1.02) {
      fitPhoto();
      return;
    }
    const target = 2.5;
    const fitted = fittedSize.get();
    const boundX = panLimit(fitted.width, width, target);
    const boundY = panLimit(fitted.height, height, target);
    scale.set(withSpring(target, settleSpring));
    x.set(
      withSpring(
        clampPhotoOffset((width / 2 - tapX) * (target - 1), boundX),
        settleSpring,
      ),
    );
    y.set(
      withSpring(
        clampPhotoOffset((height / 2 - tapY) * (target - 1), boundY),
        settleSpring,
      ),
    );
  }

  const pinch = usePinchGesture({
    enabled: focused,
    onActivate: (event) => {
      if (changingPage.get()) return;
      pinching.set(true);
      mode.set("idle");
      cancelAnimation(scale);
      cancelAnimation(x);
      cancelAnimation(y);
      cancelAnimation(track);
      cancelAnimation(dismissY);
      track.set(withSpring(-indexOnUI.get() * width, settleSpring));
      dismissY.set(withSpring(0, settleSpring));
      start.set({
        x: x.get(),
        y: y.get(),
        scale: scale.get(),
        focalX: event.focalX - width / 2,
        focalY: event.focalY - height / 2,
      });
    },
    onUpdate: (event) => {
      if (!pinching.get()) return;
      const origin = start.get();
      const next = Math.max(1, Math.min(4, origin.scale * event.scale));
      const change = next / origin.scale;
      const fitted = fittedSize.get();
      scale.set(next);
      x.set(
        clampPhotoOffset(
          event.focalX - width / 2 - (origin.focalX - origin.x) * change,
          panLimit(fitted.width, width, next),
        ),
      );
      y.set(
        clampPhotoOffset(
          event.focalY - height / 2 - (origin.focalY - origin.y) * change,
          panLimit(fitted.height, height, next),
        ),
      );
    },
    onFinalize: () => {
      if (!pinching.get()) return;
      pinching.set(false);
      if (scale.get() < 1.05) fitPhoto();
    },
  });
  const pan = usePanGesture({
    enabled: focused,
    minDistance: 9,
    maxPointers: 1,
    onActivate: () => {
      if (pinching.get() || changingPage.get()) return;
      if (scale.get() > 1.02) {
        cancelAnimation(scale);
        cancelAnimation(x);
        cancelAnimation(y);
        panOrigin.set({ x: x.get(), y: y.get() });
        mode.set("zoom");
        return;
      }
      mode.set("detect");
    },
    onUpdate: (event) => {
      if (mode.get() === "detect") {
        // Android resets translation when this recognizer activates.
        const axis = galleryAxis(event.translationX, event.translationY);
        if (!axis) return;
        const center = -indexOnUI.get() * width;
        if (axis === "horizontal") {
          cancelAnimation(track);
          panOrigin.set({ x: track.get() - center, y: 0 });
          dismissY.set(withSpring(0, settleSpring));
        } else {
          cancelAnimation(dismissY);
          panOrigin.set({ x: 0, y: dismissY.get() });
          track.set(withSpring(center, settleSpring));
        }
        mode.set(axis);
      }
      switch (mode.get()) {
        case "zoom": {
          const origin = panOrigin.get();
          const zoom = scale.get();
          const fitted = fittedSize.get();
          x.set(
            clampPhotoOffset(
              origin.x + event.translationX,
              panLimit(fitted.width, width, zoom),
            ),
          );
          y.set(
            clampPhotoOffset(
              origin.y + event.translationY,
              panLimit(fitted.height, height, zoom),
            ),
          );
          break;
        }
        case "horizontal": {
          const page = indexOnUI.get();
          const edge =
            (page === 0 && event.translationX > 0) ||
            (page === photos.length - 1 && event.translationX < 0);
          const distance = clampPhotoOffset(event.translationX, width);
          track.set(
            -page * width +
              clampPhotoOffset(
                panOrigin.get().x + distance * (edge ? 0.22 : 1),
                width,
              ),
          );
          break;
        }
        case "vertical":
          dismissY.set(Math.max(0, panOrigin.get().y + event.translationY));
          break;
      }
    },
    onDeactivate: (event) => {
      const axis = mode.get();
      mode.set("idle");
      if (axis === "horizontal") {
        const result = event.canceled
          ? "reset"
          : galleryRelease(axis, event.translationX, event.velocityX, width);
        const delta = result === "next" ? 1 : result === "previous" ? -1 : 0;
        movePage(indexOnUI.get() + delta, event.velocityX);
      }
      if (axis === "vertical") {
        const result = galleryRelease(
          axis,
          event.translationY,
          event.velocityY,
          width,
        );
        if (!event.canceled && result === "dismiss") {
          changingPage.set(true);
          dismissY.set(
            withTiming(
              height,
              { duration: motion.reveal, reduceMotion: ReduceMotion.System },
              (finished) => {
                if (finished) scheduleOnRN(onClose);
                else changingPage.set(false);
              },
            ),
          );
        } else {
          dismissY.set(withSpring(0, settleSpring));
        }
      }
    },
  });
  const doubleTap = useTapGesture({
    enabled: focused,
    numberOfTaps: 2,
    maxDelay: 240,
    maxDistance: 9,
    onDeactivate: (event) => {
      if (!event.canceled) toggleZoom(event.x, event.y);
    },
  });
  const singleTap = useTapGesture({
    enabled: focused,
    maxDistance: 9,
    onDeactivate: (event) => {
      if (!event.canceled) scheduleOnRN(toggleControls);
    },
  });
  const taps = useExclusiveGestures(doubleTap, singleTap);
  const gesture = useSimultaneousGestures(pinch, pan, taps);
  const lane = useAnimatedStyle(() => ({
    transform: [{ translateX: track.get() }, { translateY: dismissY.get() }],
    opacity: 1 - Math.min(0.42, dismissY.get() / height),
  }));
  const zoom = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: y.get() },
      { scale: scale.get() },
    ],
  }));

  const Photo = protectedMedia ? ProtectedPhoto : PublicPhoto;
  return (
    <View style={styles.stage}>
      <GestureDetector gesture={gesture}>
        <View
          collapsable={false}
          accessible
          accessibilityRole={photos.length > 1 ? "adjustable" : "image"}
          accessibilityLabel={
            title + ", photo " + (index + 1) + " of " + photos.length
          }
          accessibilityActions={[
            ...(index < photos.length - 1
              ? [{ name: "increment", label: "Next photo" }]
              : []),
            ...(index > 0
              ? [{ name: "decrement", label: "Previous photo" }]
              : []),
            { name: "zoom", label: "Toggle zoom" },
            { name: "escape", label: "Close photos" },
          ]}
          onAccessibilityEscape={onClose}
          onAccessibilityAction={({ nativeEvent }) => {
            const action = nativeEvent.actionName;
            if (action === "escape") onClose();
            if (action === "zoom")
              scheduleOnUI(toggleZoom, width / 2, height / 2);
            if (action === "increment" || action === "decrement")
              scheduleOnUI(movePage, index + (action === "increment" ? 1 : -1));
          }}
          style={styles.stage}
        >
          <Animated.View
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, lane]}
          >
            {photos.map(({ source }, page) => {
              if (Math.abs(page - index) > 1) return null;
              return (
                <Animated.View
                  key={source}
                  style={[
                    { position: "absolute", left: page * width, width, height },
                    page === index && zoom,
                  ]}
                >
                  <Photo
                    source={source}
                    label=""
                    width={width * 1.5}
                    fullDetail
                    priority={page === index ? "high" : "normal"}
                    placeholder={page === index ? "hero" : undefined}
                    preparing={delivery.pending}
                    preparedLocation={
                      delivery.locations?.[galleryPhotoId(source) ?? ""]
                    }
                    fromNonPremiumGuide={fromNonPremiumGuide}
                    aspectRatio={width / height}
                    fit="contain"
                    fallbackColor="#bfd1db"
                    style={{ backgroundColor: galleryBackdrop }}
                    onImageSize={({ width, height }) => {
                      if (
                        process.env.EXPO_PUBLIC_GALLERY_TIMING === "1" &&
                        !loaded.current.has(source)
                      ) {
                        loaded.current.add(source);
                        if (loaded.current.size === photos.length) {
                          const now = performance.now();
                          console.info(
                            "[gallery-timing] prepared",
                            Math.round(now - started.current),
                            photos.length,
                          );
                          if (opened.current !== undefined) {
                            console.info(
                              "[gallery-timing] ready",
                              Math.round(now - opened.current),
                              photos.length,
                            );
                          }
                        }
                      }
                      imageSizes.modify((previous) => {
                        "worklet";
                        return { ...previous, [source]: { width, height } };
                      });
                    }}
                  />
                </Animated.View>
              );
            })}
          </Animated.View>
        </View>
      </GestureDetector>
      {(controls || screenReader) && (
        <Animated.View
          entering={overlayIn}
          exiting={overlayOut}
          pointerEvents="box-none"
          style={{
            position: "absolute",
            top: insets.top + spacing.sm,
            left: insets.left + spacing.md,
            right: insets.right + spacing.md,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.sm,
          }}
        >
          <RoundAction
            icon="close"
            label="Close photos"
            color="#ffffff"
            style={{ backgroundColor: overlayBackground }}
            onPress={onClose}
          />
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={{
              ...typography.captionStrong,
              fontVariant: ["tabular-nums"],
              color: "#ffffff",
              backgroundColor: overlayBackground,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              borderRadius: radius.pill,
            }}
          >
            {index + 1} / {photos.length}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, overflow: "hidden", backgroundColor: galleryBackdrop },
});
