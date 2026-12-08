import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { StopCard } from "@/features/trips/stop-card";
import { radius, spacing, useAppTheme } from "@/theme";
import { stopEnter, tileEnter } from "./welcome-motion";
import {
  SceneImage,
  tourBeaches,
  tourBucketlist,
  tourCategories,
  tourStops,
  type ReportWelcomeImage,
  type WelcomeImages,
} from "./welcome-samples";

type DemoProps = {
  height: number;
  animate: boolean;
  images?: WelcomeImages;
  onImageReady?: ReportWelcomeImage;
};

const city = "Puerto Princesa City";
const showPlaces = FadeIn.duration(250).reduceMotion(ReduceMotion.System);

export function MapExperience({
  height,
  animate,
  images,
  onImageReady,
}: DemoProps) {
  const { colors, typography } = useAppTheme();
  const [stage, setStage] = useState<"categories" | "tap" | "beaches">(
    "categories",
  );
  const beaches = stage === "beaches";
  useEffect(() => {
    if (!animate || beaches) return;
    const timer = setTimeout(
      () => setStage(stage === "categories" ? "tap" : "beaches"),
      stage === "categories" ? 3500 : 180,
    );
    return () => clearTimeout(timer);
  }, [animate, beaches, stage]);

  return (
    <View style={[styles.frame, { height, backgroundColor: colors.surface }]}>
      <View style={[styles.previewHeader, { borderColor: colors.line }]}>
        <EditorialTitle size="card">{city}</EditorialTitle>
        {beaches && (
          <Text style={{ ...typography.captionStrong, color: colors.accent }}>
            Beaches
          </Text>
        )}
      </View>
      {beaches ? (
        <Animated.View
          entering={animate ? showPlaces : undefined}
          style={{ flex: 1 }}
        >
          <DestinationPages
            items={tourBeaches}
            images={images?.slice(tourCategories.length)}
            animate={animate}
          />
        </Animated.View>
      ) : (
        <View style={{ flex: 1, padding: spacing.sm, gap: spacing.sm }}>
          {[0, 2, 4].map((offset) => (
            <View
              key={offset}
              style={{ flex: 1, flexDirection: "row", gap: spacing.sm }}
            >
              {tourCategories
                .slice(offset, offset + 2)
                .map(([label, photo], index) => {
                  const tile = offset + index;
                  const selected = tile === 0 && stage === "tap";
                  const cover = (
                    <>
                      <SceneImage
                        index={tile}
                        onReady={onImageReady}
                        source={images?.[tile] ?? photo}
                        style={{ flex: 1, width: "100%" }}
                        contentFit="cover"
                        accessible={false}
                      />
                      <Text
                        numberOfLines={1}
                        style={{
                          ...typography.captionStrong,
                          color: colors.text,
                          backgroundColor: colors.raised,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: spacing.xs,
                        }}
                      >
                        {label}
                      </Text>
                      {selected && (
                        <View
                          pointerEvents="none"
                          style={[
                            StyleSheet.absoluteFill,
                            {
                              borderWidth: 2,
                              borderColor: colors.action,
                              borderRadius: radius.control,
                            },
                          ]}
                        />
                      )}
                    </>
                  );
                  return (
                    <Animated.View
                      entering={animate ? tileEnter[tile] : undefined}
                      key={label}
                      style={{
                        flex: 1,
                        transform: [{ scale: selected ? 0.96 : 1 }],
                        transitionProperty: "transform",
                        transitionDuration: animate ? 140 : 0,
                      }}
                    >
                      {tile === 0 ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Preview Beaches"
                          style={styles.category}
                          onPress={() => setStage(animate ? "tap" : "beaches")}
                        >
                          {cover}
                        </Pressable>
                      ) : (
                        <View style={styles.category}>{cover}</View>
                      )}
                    </Animated.View>
                  );
                })}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export function ItineraryExample({
  height,
  animate,
  images,
  onImageReady,
}: DemoProps) {
  const { colors, typography } = useAppTheme();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!animate || touched) return;
    const timer = setTimeout(
      () => scroll.current?.scrollToEnd({ animated: true }),
      2600,
    );
    return () => clearTimeout(timer);
  }, [animate, touched]);

  return (
    <View
      style={[
        styles.frame,
        {
          height,
          backgroundColor: colors.background,
          borderWidth: 1,
          borderColor: colors.line,
        },
      ]}
    >
      <View style={[styles.previewHeader, { borderColor: colors.line }]}>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <EditorialTitle size="card">Puerto Princesa day trip</EditorialTitle>
          <Text style={{ ...typography.caption, color: colors.muted }}>
            {city}
          </Text>
        </View>
        <View
          style={{
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.xs,
            backgroundColor: colors.raised,
            borderRadius: radius.control,
          }}
        >
          <Text style={{ ...typography.captionStrong, color: colors.accent }}>
            Day 1
          </Text>
        </View>
      </View>
      <ScrollView
        ref={scroll}
        nestedScrollEnabled
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
        onTouchStart={() => setTouched(true)}
      >
        {tourStops.map((stop, index) => (
          <Animated.View
            key={stop.name}
            entering={animate ? stopEnter[index] : undefined}
          >
            <StopCard
              number={index + 1}
              overlapping={false}
              previewImage={images?.[index] ?? stop.image}
              onPreviewPainted={onImageReady && (() => onImageReady(index))}
              stop={{
                id: stop.name,
                day_id: "welcome-day",
                position: index,
                start_time: stop.start,
                end_time: stop.end,
                notes: stop.notes,
                place: {
                  title: stop.name,
                  category: stop.category,
                  area: city,
                  image: null,
                },
              }}
            />
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

export function BucketlistExample({
  height,
  animate,
  images,
  onImageReady,
}: DemoProps) {
  return (
    <View style={[styles.frame, { height }]}>
      <DestinationPages
        items={tourBucketlist}
        images={images}
        animate={animate}
        horizontal
        onImageReady={onImageReady}
      />
    </View>
  );
}

function DestinationPages({
  items,
  images,
  animate,
  horizontal = false,
  onImageReady,
}: {
  items: readonly {
    title: string;
    image: number;
    travel?: string;
    category?: string;
  }[];
  images?: WelcomeImages;
  animate: boolean;
  horizontal?: boolean;
  onImageReady?: ReportWelcomeImage;
}) {
  const { colors, typography } = useAppTheme();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [current, setCurrent] = useState(0);
  const [touched, setTouched] = useState(false);
  const pageSize = horizontal ? size.width : size.height;

  useEffect(() => {
    const next = current + 1;
    if (!animate || touched || !pageSize || next >= items.length) return;
    const timer = setTimeout(() => {
      scroll.current?.scrollTo({
        x: horizontal ? next * pageSize : 0,
        y: horizontal ? 0 : next * pageSize,
        animated: true,
      });
      setCurrent(next);
    }, 1150);
    return () => clearTimeout(timer);
  }, [animate, current, horizontal, items.length, pageSize, touched]);

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.surface }}
      onLayout={({ nativeEvent: { layout } }) => {
        const { width, height } = layout;
        setSize((old) =>
          old.width === width && old.height === height
            ? old
            : { width, height },
        );
      }}
    >
      {size.width > 0 && size.height > 0 && (
        <ScrollView
          ref={scroll}
          horizontal={horizontal}
          pagingEnabled
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          onTouchStart={() => setTouched(true)}
          onMomentumScrollEnd={({ nativeEvent: { contentOffset } }) => {
            const offset = horizontal ? contentOffset.x : contentOffset.y;
            setCurrent(
              Math.max(
                0,
                Math.min(items.length - 1, Math.round(offset / pageSize)),
              ),
            );
          }}
        >
          {items.map((item, index) => (
            <View
              key={item.title}
              style={{ width: size.width, height: size.height }}
            >
              <View style={{ flex: 1, backgroundColor: colors.raised }}>
                <SceneImage
                  index={index}
                  onReady={onImageReady}
                  source={images?.[index] ?? item.image}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  accessible={false}
                />
                {horizontal && (
                  <View
                    style={[styles.saved, { backgroundColor: colors.surface }]}
                  >
                    <Icon
                      name="bucketChecked"
                      size={22}
                      color={colors.accent}
                    />
                  </View>
                )}
              </View>
              <View
                style={{
                  padding: spacing.md,
                  gap: spacing.xs,
                  backgroundColor: colors.surface,
                }}
              >
                <EditorialTitle size="card">{item.title}</EditorialTitle>
                <Text style={{ ...typography.caption, color: colors.muted }}>
                  {item.travel
                    ? `${item.travel} travel · ${city}`
                    : item.category}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
      <View
        pointerEvents="none"
        style={[styles.pageCount, { backgroundColor: colors.surface }]}
      >
        <Text
          accessibilityLabel={`Destination ${current + 1} of ${items.length}`}
          style={{
            ...typography.captionStrong,
            color: colors.text,
            fontVariant: ["tabular-nums"],
          }}
        >
          {current + 1} / {items.length}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: radius.sheet, overflow: "hidden" },
  previewHeader: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  category: {
    flex: 1,
    borderRadius: radius.control,
    overflow: "hidden",
    backgroundColor: "#10263a",
  },
  saved: {
    position: "absolute",
    top: spacing.md,
    left: spacing.md,
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  pageCount: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
    borderRadius: radius.pill,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
});
