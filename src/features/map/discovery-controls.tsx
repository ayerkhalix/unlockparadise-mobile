import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Icon, type IconName } from "@/components/icon";
import { EditorialTitle } from "@/components/editorial-title";
import type { MapMetadata } from "@/lib/api/contracts";
import { floating, radius, spacing, typography, useAppTheme } from "@/theme";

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
  overMap,
}: {
  categories: MapMetadata["categories"];
  selected: string;
  onSelect: (slug: string) => void;
  overMap: boolean;
}) {
  const { colors } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const tileWidth = Math.max(
    65 * Math.min(fontScale, 2),
    Math.min(88, (width - 40) / 5),
  );
  const sorted = [...categories].sort((a, b) => {
    const rank = (slug: string) =>
      categoryOrder.includes(slug)
        ? categoryOrder.indexOf(slug)
        : categoryOrder.length;
    return rank(a.slug) - rank(b.slug);
  });
  return (
    <View
      style={[
        { backgroundColor: colors.glass, borderRadius: radius.sheet },
        overMap && floating,
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 5, paddingVertical: 6 }}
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
                alignItems: "center",
                gap: 3,
                paddingHorizontal: 2,
                opacity: pressed ? 0.74 : 1,
              })}
            >
              <View
                style={{
                  width: 43,
                  height: 43,
                  borderRadius: radius.pill,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: active ? colors.accent : colors.background,
                  borderWidth: active ? 0 : 1,
                  borderColor: colors.line,
                }}
              >
                <Icon
                  name={categoryIcons[category.slug] ?? "compass"}
                  size={19}
                  color={active ? colors.onAccent : colors.text}
                />
              </View>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 11,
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
    </View>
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
      <EditorialTitle
        accessibilityRole="header"
        size="section"
        style={{ marginBottom: spacing.xs }}
      >
        Explore by area
      </EditorialTitle>
      {[{ name: "All Palawan", slug: "" }, ...areas].map((area) => (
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
            borderBottomWidth: 1,
            borderBottomColor: colors.line,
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
          <Icon name="chevron" size={17} color={colors.muted} />
        </Pressable>
      ))}
    </ScrollView>
  );
}
