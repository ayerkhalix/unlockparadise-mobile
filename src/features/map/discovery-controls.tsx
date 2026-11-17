import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Icon, type IconName } from "@/components/icon";
import type { MapMetadata } from "@/lib/api/contracts";
import { radius, spacing, typography, useAppTheme } from "@/theme";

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

export function CategoryDock({
  categories,
  selected,
  onSelect,
}: {
  categories: MapMetadata["categories"];
  selected: string;
  onSelect: (slug: string) => void;
}) {
  const { colors } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const tileWidth = Math.max(
    65 * Math.min(fontScale, 2),
    Math.min(88, (width - 2 * (spacing.md + spacing.sm)) / 5),
  );
  const sorted = [...categories].sort((a, b) => {
    const rank = (slug: string) =>
      categoryOrder.includes(slug)
        ? categoryOrder.indexOf(slug)
        : categoryOrder.length;
    return rank(a.slug) - rank(b.slug);
  });
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        paddingHorizontal: spacing.sm,
        paddingBottom: spacing.sm,
      }}
    >
      {sorted.map((category) => {
        const active = selected === category.slug;
        const label =
          category.slug === "mountain-hikes" ? "Hikes" : category.name;
        return (
          <Pressable
            key={category.slug}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(category.slug)}
            style={({ pressed }) => ({
              width: tileWidth,
              minHeight: 52,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: radius.control,
              backgroundColor: pressed ? colors.raised : "transparent",
              gap: 2,
              paddingHorizontal: 2,
              paddingVertical: spacing.xs,
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: radius.pill,
                backgroundColor: active ? colors.accent : colors.background,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon
                name={categoryIcons[category.slug] ?? "compass"}
                size={17}
                color={active ? colors.onAction : colors.text}
              />
            </View>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 12,
                lineHeight: 16,
                fontWeight: active ? "700" : "500",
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

export function AreaPicker({
  areas,
  selected,
  onSelect,
}: {
  areas: MapMetadata["areas"];
  selected: string;
  onSelect: (slug: string) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      style={{ flexShrink: 1 }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        paddingHorizontal: spacing.page,
        paddingVertical: spacing.md,
      }}
    >
      {[{ name: "All Palawan", slug: "" }, ...areas].map((area, index) => (
        <Pressable
          key={area.slug}
          accessibilityRole="button"
          accessibilityLabel={area.name}
          accessibilityState={{ selected: area.slug === selected }}
          onPress={() => onSelect(area.slug)}
          style={({ pressed }) => ({
            minHeight: 48,
            paddingVertical: spacing.md,
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
            borderTopWidth: index > 0 ? StyleSheet.hairlineWidth : 0,
            borderTopColor: colors.line,
            opacity: pressed ? 0.72 : 1,
          })}
        >
          <Icon
            name={area.slug ? "pin" : "compass"}
            color={colors.accent}
            size={18}
          />
          <Text
            style={{
              ...typography.body,
              flex: 1,
              color: area.slug === selected ? colors.accent : colors.text,
            }}
          >
            {area.name}
          </Text>
          {area.slug === selected && (
            <Icon name="check" size={17} color={colors.accent} />
          )}
        </Pressable>
      ))}
    </ScrollView>
  );
}
