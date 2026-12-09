import { Stack, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon, type IconName } from "@/components/icon";
import { radius, spacing, useAppTheme } from "@/theme";

type Tip = { title: string; text: string; icon: IconName };

const mapTips: Tip[] = [
  {
    title: "Choose an area",
    text: "Each pin on the map marks an area. Tap one to see the destinations you can explore there.",
    icon: "pin",
  },
  {
    title: "Browse by category",
    text: "Explore up to six categories at a time. Swipe left when more are available, then tap a category to see its destinations.",
    icon: "photos",
  },
  {
    title: "Search and filter",
    text: "Find a destination by name in Browse. Refine your results by transport, travel time, or features for that category.",
    icon: "filters",
  },
  {
    title: "Face north",
    text: "The Map button’s needle points north. Tap Map again to turn the map north-up at your current center and zoom.",
    icon: "compass",
  },
];

const itineraryTips: Tip[] = [
  {
    title: "Create an itinerary",
    text: "Name your trip, set your travel dates or choose flexible days, and select the area you’ll explore.",
    icon: "trips",
  },
  {
    title: "Add destinations",
    text: "Search for a stop by name or tap Explore options to find destinations in your trip area.",
    icon: "search",
  },
  {
    title: "Schedule your day",
    text: "Set a visit time and add a note for each stop. Leave a stop flexible if you don’t have a time in mind.",
    icon: "clock",
  },
  {
    title: "My route",
    text: "See the stops for each day mapped in the order you plan to visit them.",
    icon: "map",
  },
  {
    title: "Optimize route",
    text: "Use My route to find a shorter order for flexible stops. Stops with scheduled times keep their positions.",
    icon: "navigation",
  },
  {
    title: "Export itinerary",
    text: "Tap Export to save or share a copy of your itinerary.",
    icon: "share",
  },
];

function TipSection({ title, tips }: { title: string; tips: Tip[] }) {
  const { colors, typography } = useAppTheme();
  return (
    <View
      style={[
        styles.section,
        { backgroundColor: colors.surface, borderColor: colors.line },
      ]}
    >
      <EditorialTitle size="section" accessibilityRole="header">
        {title}
      </EditorialTitle>
      {tips.map(({ icon, title, text }, index) => (
        <View
          key={title}
          style={[
            styles.row,
            index > 0 && {
              borderTopWidth: StyleSheet.hairlineWidth,
              borderColor: colors.line,
            },
          ]}
        >
          <View style={[styles.icon, { backgroundColor: colors.raised }]}>
            <Icon name={icon} size={19} color={colors.accent} />
          </View>
          <View style={styles.copy}>
            <Text
              accessibilityRole="header"
              style={{ ...typography.labelStrong, color: colors.text }}
            >
              {title}
            </Text>
            <Text style={{ ...typography.body, color: colors.muted }}>
              {text}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export default function FeatureTips() {
  const { topic } = useLocalSearchParams<{ topic?: string }>();
  const { colors } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: spacing.xl + bottom },
      ]}
    >
      <Stack.Screen
        options={{
          title:
            topic === "itinerary"
              ? "Itinerary tips"
              : topic === "map"
                ? "Map tips"
                : "Tips",
        }}
      />
      {topic !== "itinerary" && (
        <TipSection title="Explore the map" tips={mapTips} />
      )}
      {topic !== "map" && (
        <TipSection title="Itinerary planner" tips={itineraryTips} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.page,
    gap: spacing.lg,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
  },
  section: {
    padding: spacing.md,
    paddingHorizontal: spacing.page,
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  row: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  copy: { flex: 1, gap: spacing.xs },
});
