import { useCallback, useEffect, useRef, type ComponentRef } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Pressable } from "react-native-gesture-handler";
import { Icon, type IconName } from "@/components/icon";
import { PublicPhoto } from "@/components/public-photo";
import type { MapMetadata } from "@/lib/api/contracts";
import { photoCrop } from "@/lib/media/public-image";
import { radius, spacing, useAppTheme } from "@/theme";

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
const categoryOrder = Object.keys(categoryIcons);
const discoveryOrder = [
  "beaches",
  "islands",
  "rivers",
  "waterfalls",
  "mountain-hikes",
  "others",
  "restaurants",
  "coffee",
];
type Categories = Readonly<MapMetadata["categories"]>;

function orderedCategories(categories: Categories, discovery = false) {
  const order = discovery ? discoveryOrder : categoryOrder;
  const rank = (slug: string) => {
    const index = order.indexOf(slug);
    return index === -1 ? order.length : index;
  };
  if (categories.some((category) => category.displayOrder)) {
    return categories;
  }
  return [...categories].sort((a, b) => rank(a.slug) - rank(b.slug));
}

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

function categoryGridLayout(
  width: number,
  fontScale: number,
  largeTiles: boolean,
) {
  const frame = Math.min(width, 600);
  const columns = fontScale >= 1.6 ? 1 : 2;
  const inset = largeTiles ? spacing.sm : spacing.page;
  const gap = largeTiles ? spacing.xs + 2 : spacing.sm;
  const tileWidth = (frame - 2 * inset - (columns - 1) * gap) / columns;
  const tileHeight = largeTiles
    ? Math.max(100, tileWidth / (columns === 2 ? 2 : 2.5))
    : Math.max(88, Math.min(110, tileWidth / 1.8));
  return { frame, columns, tileWidth, tileHeight, inset, gap };
}

export function CategoryCards({
  categories,
  onSelect,
  viewportHeight,
  unavailable,
  discovery = false,
  onScrollToGroup,
  largeTiles = false,
  layoutCount,
}: {
  categories: Categories;
  onSelect: (slug: string) => void;
  viewportHeight?: number;
  unavailable?: ReadonlySet<string>;
  discovery?: boolean;
  onScrollToGroup?: (y: number) => void;
  largeTiles?: boolean;
  layoutCount?: number;
}) {
  const { width, fontScale } = useWindowDimensions();
  const { colors, typography } = useAppTheme();
  const { frame, columns, tileWidth, tileHeight, inset, gap } =
    categoryGridLayout(width, fontScale, largeTiles);
  const ordered = orderedCategories(categories, discovery);
  const rows = Math.max(
    1,
    Math.ceil((layoutCount ?? ordered.length) / columns),
  );
  const fillsViewport = viewportHeight !== undefined;
  const paddingTop = largeTiles ? spacing.sm : spacing.md;
  const paddingBottom = fillsViewport && !largeTiles ? spacing.md : 0;
  const rowHeight = Math.max(
    tileHeight,
    ((viewportHeight ?? 0) - paddingTop - paddingBottom - (rows - 1) * gap) /
      rows,
  );
  if (onScrollToGroup) {
    const groups: Categories[] = [];
    const pageSize = 6;
    for (let start = 0; start < ordered.length; start += pageSize) {
      groups.push(ordered.slice(start, start + pageSize));
    }
    return (
      <CategoryPages
        groups={groups}
        width={frame}
        height={viewportHeight ?? 0}
        unavailable={unavailable}
        onSelect={onSelect}
        onScrollTo={onScrollToGroup}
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
        const lastInOddGrid =
          fillsViewport &&
          columns === 2 &&
          ordered.length % 2 === 1 &&
          index === ordered.length - 1;
        const cardWidth = lastInOddGrid ? frame - 2 * inset : tileWidth;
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
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.line,
              backgroundColor: colors.surface,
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
                fit="cover"
                original
                fullDetail
                label={category.name}
                style={{
                  height: Math.max(52, rowHeight - 34),
                  aspectRatio: undefined,
                }}
              />
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.xs,
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.xs,
                minHeight: 32,
              }}
            >
              {!discovery && (
                <Icon
                  name={categoryIcons[category.slug] ?? "compass"}
                  color={colors.accent}
                  size={15}
                />
              )}
              <Text
                style={{
                  ...(largeTiles
                    ? typography.labelStrong
                    : typography.captionStrong),
                  color: colors.text,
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
  onScrollTo,
}: {
  groups: Categories[];
  width: number;
  height: number;
  unavailable?: ReadonlySet<string>;
  onSelect: (slug: string) => void;
  onScrollTo: (y: number) => void;
}) {
  const { colors, typography } = useAppTheme();
  const offsets = useRef<number[]>([]);
  const hasMore = groups.length > 1;
  const pageControlHeight = 48;
  return (
    <View style={{ alignSelf: "center", width }}>
      {groups.map((items, index) => {
        const next = index < groups.length - 1;
        return (
          <View
            key={items[0].slug}
            onLayout={({ nativeEvent }) => {
              offsets.current[index] = nativeEvent.layout.y;
            }}
            style={{ width, minHeight: height }}
          >
            <CategoryCards
              categories={items}
              onSelect={onSelect}
              unavailable={unavailable}
              viewportHeight={
                height - (hasMore ? pageControlHeight + spacing.sm : 0)
              }
              discovery
              largeTiles
              layoutCount={groups[0].length}
            />
            {hasMore && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  const y = offsets.current[next ? index + 1 : 0];
                  if (y !== undefined) onScrollTo(y);
                }}
                style={({ pressed }) => ({
                  alignSelf: "center",
                  minHeight: pageControlHeight,
                  marginTop: spacing.sm,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Text style={{ ...typography.label, color: colors.accent }}>
                  {next ? "More categories" : "First categories"}
                </Text>
                <Icon
                  name={next ? "down" : "back"}
                  color={colors.accent}
                  size={16}
                />
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );
}
