import {
  useCallback,
  useContext,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { Icon } from "@/components/icon";
import { PhotoShade } from "@/components/photo-shade";
import { LaunchInProgress } from "@/lib/startup/map-surface";
import { brand, radius, spacing, useAppTheme } from "@/theme";
import {
  BucketlistExample,
  ItineraryExample,
  MapExperience,
} from "./welcome-demos";
import {
  mapEnter,
  pinEnter,
  podiumEnter,
  tileEnter,
  trophyEnter,
  visitEnter,
} from "./welcome-motion";
import {
  firstPaintImages,
  SceneImage,
  tourMap,
  tourUnlockedVisit,
  tourVisits,
  type ReportWelcomeImage,
  type WelcomeImages,
} from "./welcome-samples";

// Positions in the map illustration's 400 × 320 viewBox.
const markers = [
  { name: "Balabac", x: 105.2, y: 286.6, labelTop: 0 },
  { name: "Puerto Princesa City", x: 203.7, y: 181.6, labelTop: 0 },
  { name: "El Nido", x: 243.2, y: 95.2, labelTop: -12 },
  { name: "Coron", x: 290.4, y: 46, labelTop: 1 },
  { name: "Busuanga", x: 275.7, y: 37, labelTop: -13, labelLeft: true },
] as const;

export function WelcomeArt({
  step,
  height,
  animate,
  onPainted,
  images,
}: {
  step: number;
  height: number;
  animate: boolean;
  onPainted?: () => void;
  images?: WelcomeImages;
}) {
  const loadedImages = useRef(new Set<number>());
  const { colors, typography } = useAppTheme();
  const frame = [styles.frame, { minHeight: height }];
  const expected = firstPaintImages[step];

  const recordImage = useCallback(
    (index: number) => {
      if (index >= expected || loadedImages.current.has(index)) return;
      loadedImages.current.add(index);
      if (loadedImages.current.size === expected) onPainted?.();
    },
    [expected, onPainted],
  );
  const onImageReady = onPainted ? recordImage : undefined;
  const demo = { height, animate, images, onImageReady };

  if (step === 0)
    return (
      <WelcomeMapArt
        height={height}
        animate={animate}
        onImageReady={onImageReady}
        source={images?.[0] ?? tourMap}
      />
    );
  if (step === 1) return <MapExperience {...demo} />;
  if (step === 2) return <ItineraryExample {...demo} />;
  if (step === 3) return <BucketlistExample {...demo} />;

  if (step === 4)
    return (
      <View style={[frame, styles.panel, { backgroundColor: colors.raised }]}>
        <Text style={{ ...typography.captionStrong, color: colors.accent }}>
          Visit preview · Coming soon
        </Text>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          {tourVisits.map(([name, photo], index) => (
            <Animated.View
              key={name}
              entering={animate ? tileEnter[index * 2] : undefined}
              style={[
                styles.photoTile,
                { minHeight: Math.max(92, height * 0.53) },
              ]}
            >
              <SceneImage
                index={index}
                onReady={onImageReady}
                source={images?.[index] ?? photo}
                accessible={false}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
              <PhotoShade caption />
              <Text
                style={{ ...typography.labelStrong, color: brand.photoPanel }}
              >
                {name}
              </Text>
            </Animated.View>
          ))}
        </View>
        <Animated.View
          entering={animate ? visitEnter : undefined}
          style={[styles.unlockedVisit, { backgroundColor: colors.surface }]}
        >
          <SceneImage
            index={tourVisits.length}
            source={images?.[tourVisits.length] ?? tourUnlockedVisit.image}
            accessible={false}
            style={styles.visitPhoto}
            contentFit="cover"
          />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text style={{ ...typography.captionStrong, color: colors.accent }}>
              Trip unlocked
            </Text>
            <Text style={{ ...typography.labelStrong, color: colors.text }}>
              {tourUnlockedVisit.title}
            </Text>
          </View>
          <View style={[styles.visitCheck, { backgroundColor: colors.raised }]}>
            <Icon name="check" color={colors.accent} size={18} />
          </View>
        </Animated.View>
      </View>
    );

  return (
    <View
      onLayout={onPainted}
      style={[
        frame,
        {
          backgroundColor: brand.photoInk,
          padding: spacing.lg,
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.md,
        },
      ]}
    >
      <Animated.View entering={animate ? trophyEnter : undefined}>
        <Icon name="trophy" size={52} color={brand.explorerPlus} />
      </Animated.View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          gap: spacing.xs,
        }}
      >
        {[2, 1, 3].map((rank, index) => (
          <Animated.View
            key={rank}
            entering={animate ? podiumEnter[index] : undefined}
            style={{
              width: 48,
              height: 70 - rank * 12,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: rank === 1 ? brand.explorerPlus : colors.raised,
              borderTopLeftRadius: radius.control,
              borderTopRightRadius: radius.control,
            }}
          >
            <Text
              style={{
                ...typography.labelStrong,
                color: rank === 1 ? brand.photoInk : colors.text,
              }}
            >
              {rank}
            </Text>
          </Animated.View>
        ))}
      </View>
      <Text style={{ ...typography.label, color: brand.explorerPlus }}>
        Explorer+ · Coming soon
      </Text>
    </View>
  );
}

function WelcomeMapArt({
  height,
  animate,
  onImageReady,
  source,
}: {
  height: number;
  animate: boolean;
  onImageReady?: ReportWelcomeImage;
  source: ComponentProps<typeof Image>["source"];
}) {
  const launching = useContext(LaunchInProgress);
  const { typography } = useAppTheme();
  const [width, setWidth] = useState(0);
  const scale = Math.min(width / 400, height / 320);
  const left = (width - 400 * scale) / 2;
  const top = (height - 320 * scale) / 2;
  const labelSize = Math.max(10, 12.5 * scale);

  return (
    <View style={[styles.frame, { height, backgroundColor: "#0c2b3e" }]}>
      <Animated.View
        entering={animate ? mapEnter : undefined}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={StyleSheet.absoluteFill}
      >
        <SceneImage
          index={0}
          onReady={onImageReady}
          source={source}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          accessible
          accessibilityLabel="Palawan map preview with Balabac, Puerto Princesa City, El Nido, Coron, and Busuanga"
        />
        {!launching &&
          width > 0 &&
          markers.map((pin, index) => (
            <Animated.View
              key={pin.name}
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              entering={animate ? pinEnter[index] : undefined}
              style={[
                styles.pin,
                {
                  left: left + pin.x * scale - 9,
                  top: top + pin.y * scale - 9,
                },
              ]}
            >
              <View style={styles.pinDot} />
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.15}
                style={{
                  ...typography.captionStrong,
                  position: "absolute",
                  top: pin.labelTop,
                  ...("labelLeft" in pin ? { right: 21 } : { left: 21 }),
                  width: Math.max(
                    60,
                    Math.min(
                      155,
                      ("labelLeft" in pin
                        ? left + pin.x * scale
                        : width - left - pin.x * scale) - 15,
                    ),
                  ),
                  textAlign: "labelLeft" in pin ? "right" : "left",
                  fontSize: labelSize,
                  lineHeight: labelSize * 1.35,
                  color: brand.photoPanel,
                }}
              >
                {pin.name}
              </Text>
            </Animated.View>
          ))}
      </Animated.View>
      <Text style={[styles.mapLabel, { ...typography.captionStrong }]}>
        Map preview
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: radius.sheet, overflow: "hidden" },
  panel: { justifyContent: "center", padding: spacing.md, gap: spacing.sm },
  photoTile: {
    flex: 1,
    borderRadius: radius.control,
    overflow: "hidden",
    justifyContent: "flex-end",
    backgroundColor: brand.photoInk,
    padding: spacing.sm,
  },
  unlockedVisit: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radius.control,
    padding: spacing.sm,
  },
  visitPhoto: { width: 64, height: 52, borderRadius: radius.control - 4 },
  visitCheck: { padding: spacing.sm, borderRadius: radius.pill },
  pin: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: "rgba(92,221,210,.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  pinDot: {
    width: 12,
    height: 12,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: "#f2fff9",
    backgroundColor: "#34c9ba",
  },
  mapLabel: {
    color: brand.photoPanel,
    position: "absolute",
    left: spacing.md,
    top: spacing.sm,
  },
});
