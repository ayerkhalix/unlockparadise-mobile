import { useEffect, useRef, type ComponentRef } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Icon, type IconName } from "@/components/icon";
import { PhotoShade } from "@/components/photo-shade";
import { PublicPhoto } from "@/components/public-photo";
import type { MapMetadata } from "@/lib/api/contracts";
import { brand, radius, spacing, useAppTheme } from "@/theme";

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
  "waterfalls",
  "rivers",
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
  const offsets = useRef(new Map<string, number>());
  const tileWidth = Math.max(
    65 * Math.min(fontScale, 2),
    Math.min(88, (width - 2 * (spacing.md + spacing.sm)) / 5),
  );
  const sorted = orderedCategories(categories, discovery);
  const buttons = filters
    ? [{ slug: "", name: "Categories" }, ...sorted]
    : sorted;
  useEffect(() => {
    if (!discovery) return;
    const x = offsets.current.get(selected);
    if (x !== undefined)
      dock.current?.scrollTo({
        x: Math.max(0, x - tileWidth),
        animated: false,
      });
  }, [discovery, selected, tileWidth]);
  return (
    <ScrollView
      ref={dock}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        paddingHorizontal: filters ? spacing.page : spacing.sm,
        paddingBottom: filters && compact ? spacing.xs : spacing.sm,
        gap: filters ? (compact ? spacing.xs : spacing.sm) : 0,
      }}
    >
      {buttons.map((category) => {
        const active = selected === category.slug;
        const label =
          category.slug === "mountain-hikes" ? "Hikes" : category.name;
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
                    offsets.current.set(category.slug, layout.x);
                    if (active)
                      dock.current?.scrollTo({
                        x: Math.max(0, layout.x - tileWidth),
                        animated: false,
                      });
                  }
                : undefined
            }
            style={({ pressed }) => ({
              width: filters ? undefined : tileWidth,
              minHeight: filters ? 44 : compact ? 52 : 72,
              flexDirection: filters ? "row" : "column",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: filters ? radius.pill : radius.control,
              borderWidth: filters ? 1 : 0,
              borderColor: active ? colors.accent : colors.line,
              backgroundColor: discovery
                ? "transparent"
                : active || pressed
                  ? colors.raised
                  : filters
                    ? colors.surface
                    : "transparent",
              gap: filters ? spacing.xs : 2,
              paddingHorizontal: filters
                ? compact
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
                  ? typography.caption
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

export function categoryGridLayout(width: number, fontScale: number) {
  const frame = Math.min(width, 600);
  const columns = fontScale >= 1.6 ? 1 : 2;
  const tileWidth =
    (frame - 2 * spacing.page - (columns - 1) * spacing.sm) / columns;
  const tileHeight = Math.max(88, Math.min(110, tileWidth / 1.8));
  return { frame, columns, tileWidth, tileHeight };
}

export function CategoryCards({
  categories,
  onSelect,
  viewportHeight,
  unavailable,
  discovery = false,
  group = false,
}: {
  categories: Categories;
  onSelect: (slug: string) => void;
  viewportHeight?: number;
  unavailable?: ReadonlySet<string>;
  discovery?: boolean;
  group?: boolean;
}) {
  const { width, fontScale } = useWindowDimensions();
  const { colors, typography } = useAppTheme();
  const { frame, columns, tileWidth, tileHeight } = categoryGridLayout(
    width,
    fontScale,
  );
  const ordered = orderedCategories(categories, discovery);
  const rows = Math.max(1, Math.ceil(ordered.length / columns));
  const fillsViewport = viewportHeight !== undefined;
  const rowHeight = Math.max(
    tileHeight,
    ((viewportHeight ?? 0) - 2 * spacing.md - (rows - 1) * spacing.sm) / rows,
  );
  if (group) {
    const groups = [
      ordered.filter(
        ({ slug }) =>
          discoveryOrder.indexOf(slug) >= 0 && discoveryOrder.indexOf(slug) < 4,
      ),
      ordered.filter(({ slug }) => discoveryOrder.indexOf(slug) >= 4),
      ordered.filter(({ slug }) => !discoveryOrder.includes(slug)),
    ].filter((items) => items.length);
    return (
      <View style={{ paddingBottom: spacing.lg }}>
        {groups.map((items, index) => (
          <View key={items[0].slug}>
            <CategoryCards
              categories={items}
              onSelect={onSelect}
              unavailable={unavailable}
              discovery
              viewportHeight={
                2 * Math.max(118, tileWidth / 1.5) + spacing.sm + 2 * spacing.md
              }
            />
            {index === 0 && groups.length > 1 && (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: spacing.xs,
                }}
              >
                <Text style={{ ...typography.caption, color: colors.muted }}>
                  More categories
                </Text>
                <Icon name="down" color={colors.muted} size={14} />
              </View>
            )}
          </View>
        ))}
      </View>
    );
  }
  return (
    <View
      style={{
        width: frame,
        alignSelf: "center",
        paddingHorizontal: spacing.page,
        paddingTop: spacing.md,
        paddingBottom: fillsViewport ? spacing.md : undefined,
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
      }}
    >
      {ordered.map((category, index) => {
        const disabled = unavailable?.has(category.slug) ?? false;
        const lastInOddGrid =
          fillsViewport &&
          columns === 2 &&
          ordered.length % 2 === 1 &&
          index === ordered.length - 1;
        const cardWidth = lastInOddGrid ? frame - 2 * spacing.page : tileWidth;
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
              borderRadius: radius.control,
              overflow: "hidden",
              justifyContent: "flex-end",
              padding: spacing.sm,
              backgroundColor: colors.raised,
              opacity: disabled ? 0.55 : pressed ? (discovery ? 0.9 : 0.8) : 1,
            })}
          >
            <View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={StyleSheet.absoluteFill}
            >
              <PublicPhoto
                source={category.image}
                sourceAspectRatio={category.imageAspectRatio}
                width={cardWidth}
                aspectRatio={cardWidth / rowHeight}
                label={category.name}
                style={{ height: "100%", aspectRatio: undefined }}
              />
              <PhotoShade caption={discovery} />
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.xs,
                alignSelf: "flex-start",
                maxWidth: "100%",
                backgroundColor: discovery
                  ? "transparent"
                  : `${brand.photoInk}E0`,
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.xs,
                borderRadius: spacing.sm,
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
                  ...(discovery
                    ? typography.caption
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
