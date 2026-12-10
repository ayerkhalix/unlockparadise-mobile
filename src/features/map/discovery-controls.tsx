import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useQueries } from "@tanstack/react-query";
import { api } from "@/lib/query/provider";
import { placesPath, placesSchema, publicPhotos } from "@/lib/api/places";
import { Pressable } from "react-native-gesture-handler";
import { Icon, type IconName } from "@/components/icon";
import { PublicPhoto } from "@/components/public-photo";
import { PhotoShade } from "@/components/photo-shade";
import { useReducedLoadingMotion } from "@/lib/loading-motion";
import { photoCrop } from "@/lib/media/public-image";
import { brand, radius, spacing, useAppTheme } from "@/theme";
import {
  categoryGrid,
  categoryPageControlHeight,
  categoryPageSize,
  orderedCategories,
  type Categories,
} from "./category-grid";

const categoryIcons: Record<string, IconName> = {
  beaches: "beach",
  islands: "islands",
  waterfalls: "waterfall",
  "mountain-hikes": "hike",
  coffee: "coffee",
  rivers: "river",
  restaurants: "food",
  others: "compass",
};

export function CategoryDock({
  categories,
  selected,
  onSelect,
  compact = false,
  filters = false,
  discovery = false,
}: {
  categories: Categories;
  selected: string;
  onSelect: (slug: string) => void;
  compact?: boolean;
  filters?: boolean;
  discovery?: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const dock = useRef<ComponentRef<typeof ScrollView>>(null);
  const pillFrames = useRef(new Map<string, { x: number; width: number }>());
  const viewport = useRef({ x: 0, width: 0 });
  const tileWidth = Math.max(
    65 * Math.min(fontScale, 2),
    Math.min(88, (width - 2 * (spacing.md + spacing.sm)) / 5),
  );
  const sorted = orderedCategories(categories, discovery);
  const buttons = filters
    ? [{ slug: "", name: "Categories" }, ...sorted]
    : sorted;
  const revealSelection = useCallback(() => {
    if (!discovery) return;
    const pill = pillFrames.current.get(selected);
    const frame = viewport.current;
    if (!pill || !frame.width) return;
    const right = pill.x + pill.width;
    if (pill.x < frame.x) {
      dock.current?.scrollTo({
        x: Math.max(0, pill.x - spacing.page),
        animated: false,
      });
    } else if (right > frame.x + frame.width) {
      dock.current?.scrollTo({
        x: Math.max(0, right - frame.width + spacing.page),
        animated: false,
      });
    }
  }, [discovery, selected]);
  useEffect(revealSelection, [revealSelection]);
  return (
    <ScrollView
      ref={dock}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onLayout={({ nativeEvent }) => {
        viewport.current.width = nativeEvent.layout.width;
        revealSelection();
      }}
      onScroll={({ nativeEvent }) => {
        viewport.current.x = nativeEvent.contentOffset.x;
      }}
      scrollEventThrottle={32}
      contentContainerStyle={{
        paddingHorizontal: filters ? spacing.page : spacing.sm,
        paddingBottom: filters && compact ? spacing.xs : spacing.sm,
        gap: filters ? (compact && !discovery ? spacing.xs : spacing.sm) : 0,
      }}
    >
      {buttons.map((category) => {
        const active = selected === category.slug;
        const label = category.name;
        return (
          <Pressable
            key={category.slug}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            hitSlop={discovery ? { top: 2, bottom: 2 } : undefined}
            onPress={() => onSelect(category.slug)}
            onLayout={
              discovery
                ? ({ nativeEvent: { layout } }) => {
                    pillFrames.current.set(category.slug, layout);
                    if (active) revealSelection();
                  }
                : undefined
            }
            style={({ pressed }) => ({
              width: filters ? undefined : tileWidth,
              minHeight: filters ? (discovery ? 48 : 44) : compact ? 52 : 72,
              flexDirection: filters ? "row" : "column",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: filters ? radius.pill : radius.control,
              borderWidth: filters ? 1 : 0,
              borderColor: active ? colors.accent : colors.line,
              backgroundColor:
                active || pressed
                  ? colors.raised
                  : filters
                    ? colors.surface
                    : "transparent",
              gap: filters ? spacing.xs : 2,
              paddingHorizontal: filters
                ? compact && !discovery
                  ? spacing.sm
                  : spacing.md
                : 2,
              paddingVertical: spacing.xs,
              opacity: pressed ? (discovery ? 0.84 : 0.65) : 1,
            })}
          >
            {!discovery && (
              <View
                style={{
                  width: filters ? 18 : compact ? 24 : 32,
                  height: filters ? 18 : compact ? 24 : 32,
                  borderRadius: radius.pill,
                  backgroundColor: "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon
                  name={categoryIcons[category.slug] ?? "compass"}
                  size={filters ? 16 : compact ? 19 : 24}
                  color={active ? colors.accent : colors.text}
                />
              </View>
            )}
            <Text
              numberOfLines={1}
              style={{
                ...(discovery
                  ? active
                    ? typography.captionStrong
                    : typography.caption
                  : active
                    ? typography.captionStrong
                    : typography.caption),
                color: active ? colors.accent : colors.muted,
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function CategoryCards({
  categories,
  coverArea,
  onSelect,
  viewportHeight,
  unavailable,
  discovery = false,
  paged = false,
  largeTiles = false,
  layoutCount,
}: {
  categories: Categories;
  coverArea?: string;
  onSelect: (slug: string) => void;
  viewportHeight?: number;
  unavailable?: ReadonlySet<string>;
  discovery?: boolean;
  paged?: boolean;
  largeTiles?: boolean;
  layoutCount?: number;
}) {
  const { width, fontScale } = useWindowDimensions();
  const { typography } = useAppTheme();
  const missing =
    coverArea === undefined
      ? []
      : categories.filter(
          (category) => !category.image && !unavailable?.has(category.slug),
        );
  const covers = useQueries({
    queries: missing.map(({ slug }) => ({
      queryKey: ["public", "category-cover", coverArea, slug],
      staleTime: 300_000,
      queryFn: async ({ signal }) => {
        const listing = await api.get(
          placesPath(coverArea ?? "", slug, "", 0, undefined, 100),
          placesSchema,
          { signal },
        );
        const ordinary = listing.data.find(
          (place) => !place.vip_content && publicPhotos(place).length,
        );
        return ordinary ? (publicPhotos(ordinary)[0]?.source ?? "") : "";
      },
    })),
  });
  const images = new Map(
    missing.map(({ slug }, index) => [slug, covers[index]?.data]),
  );
  const ordered = orderedCategories(
    categories.map((category) => ({
      ...category,
      image: category.image || images.get(category.slug) || "",
    })),
    discovery,
  );
  const {
    frame,
    tileWidth,
    lastTileWidth,
    rowHeight,
    inset,
    gap,
    paddingTop,
    paddingBottom,
  } = categoryGrid(
    width,
    fontScale,
    ordered.length,
    largeTiles,
    viewportHeight,
    layoutCount,
  );
  if (paged && ordered.length) {
    const groups: Categories[] = [];
    for (let start = 0; start < ordered.length; start += categoryPageSize) {
      groups.push(ordered.slice(start, start + categoryPageSize));
    }
    return (
      <CategoryPages
        groups={groups}
        width={frame}
        height={viewportHeight ?? 0}
        unavailable={unavailable}
        onSelect={onSelect}
      />
    );
  }
  return (
    <View
      style={{
        width: frame,
        alignSelf: "center",
        paddingHorizontal: inset,
        paddingTop,
        paddingBottom,
        flexDirection: "row",
        flexWrap: "wrap",
        gap,
      }}
    >
      {ordered.map((category, index) => {
        const disabled = unavailable?.has(category.slug) ?? false;
        const cardWidth =
          index === ordered.length - 1 ? lastTileWidth : tileWidth;
        const photo = category.image ? photoCrop(category.image) : undefined;
        return (
          <Pressable
            key={category.slug}
            accessibilityRole="button"
            accessibilityLabel={
              disabled
                ? `${category.name}, no destinations in this area`
                : `Browse ${category.name}`
            }
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={() => onSelect(category.slug)}
            style={({ pressed }) => ({
              width: cardWidth,
              minHeight: rowHeight,
              borderRadius: largeTiles ? radius.card : radius.control,
              overflow: "hidden",
              backgroundColor: brand.mapWater,
              opacity: disabled ? 0.55 : pressed ? (discovery ? 0.9 : 0.8) : 1,
            })}
          >
            <View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <PublicPhoto
                source={photo?.source}
                width={cardWidth}
                x={photo?.x}
                y={photo?.y}
                sourceAspectRatio={category.imageAspectRatio}
                aspectRatio={cardWidth / rowHeight}
                fit="cover"
                label={category.name}
                fallbackColor={brand.photoPanel}
                fallbackIcon="photos"
                style={{
                  height: rowHeight,
                  aspectRatio: undefined,
                }}
              />
              <PhotoShade caption />
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                gap: spacing.xs,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
              }}
            >
              {!discovery && (
                <Icon
                  name={categoryIcons[category.slug] ?? "compass"}
                  color={brand.photoPanel}
                  size={15}
                />
              )}
              <Text
                style={{
                  ...(largeTiles
                    ? typography.labelStrong
                    : typography.captionStrong),
                  color: brand.photoPanel,
                  flexShrink: 1,
                }}
              >
                {category.name}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function CategoryPages({
  groups,
  width,
  height,
  unavailable,
  onSelect,
}: {
  groups: Categories[];
  width: number;
  height: number;
  unavailable?: ReadonlySet<string>;
  onSelect: (slug: string) => void;
}) {
  const { colors, typography } = useAppTheme();
  const reduced = useReducedLoadingMotion();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [page, setPage] = useState(0);
  const hasMore = groups.length > 1;
  const pageControlHeight = categoryPageControlHeight;
  const next = page < groups.length - 1;
  const gridHeight = Math.max(0, height - (hasMore ? pageControlHeight : 0));
  return (
    <View style={{ alignSelf: "center", width }}>
      <ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        directionalLockEnabled
        scrollEnabled={hasMore}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        scrollEventThrottle={48}
        onScroll={({ nativeEvent }) =>
          setPage(
            Math.max(
              0,
              Math.min(
                groups.length - 1,
                Math.round(nativeEvent.contentOffset.x / width),
              ),
            ),
          )
        }
      >
        {groups.map((items, index) => (
          <View
            key={items[0].slug}
            accessibilityElementsHidden={index !== page}
            importantForAccessibility={
              index === page ? "auto" : "no-hide-descendants"
            }
            style={{ width, minHeight: gridHeight }}
          >
            <CategoryCards
              categories={items}
              onSelect={onSelect}
              unavailable={unavailable}
              viewportHeight={gridHeight}
              discovery
              largeTiles
              layoutCount={groups[0].length}
            />
          </View>
        ))}
      </ScrollView>
      {hasMore && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            next ? "Show more categories" : "Back to first categories"
          }
          accessibilityHint={`Page ${page + 1} of ${groups.length}`}
          onPress={() =>
            scroll.current?.scrollTo({
              x: (next ? page + 1 : 0) * width,
              animated: !reduced,
            })
          }
          style={({ pressed }) => ({
            alignSelf: "center",
            minHeight: pageControlHeight,
            paddingHorizontal: spacing.md,
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.xs,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          {next ? null : <Icon name="back" color={colors.accent} size={16} />}
          <Text style={{ ...typography.label, color: colors.accent }}>
            {next ? "Swipe left for more categories" : "First categories"}
          </Text>
          {next && <Icon name="chevron" color={colors.accent} size={16} />}
        </Pressable>
      )}
    </View>
  );
}
