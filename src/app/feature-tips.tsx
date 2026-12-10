import { Stack, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon, type IconName } from "@/components/icon";
import { radius, spacing, useAppTheme } from "@/theme";

type Tip = { title: string; text: string; icon: IconName };

const mapTips: Tip[] = [
  {
    title: "Choose an Area",
    text: "Each point you see on the map are considered as Areas",
    icon: "pin",
  },
  {
    title: "Browse by Category",
    text: "We've organized destinations into six categories to match your travel preferences",
    icon: "photos",
  },
  {
    title: "Search/ Filter",
    text: "Search Destination by name or apply filters to find destinations that best match your preferences",
    icon: "filters",
  },
];

const itineraryTips: Tip[] = [
  {
    title: "Add/Create Itinerary",
    text: "Name your trip, set your travel dates, and select the area you plan to explore",
    icon: "trips",
  },
  {
    title: "Add Destinations",
    text: "Search or explore options to add destinations to your itinerary",
    icon: "search",
  },
  {
    title: "Schedule Your Day",
    text: "set time and add notes on each added destination",
    icon: "clock",
  },
  {
    title: "My route",
    text: "See your planned route mapped out in order",
    icon: "map",
  },
  {
    title: "Optimize Route",
    text: "Find the most efficient order to visit your destinations",
    icon: "navigation",
  },
  {
    title: "Export Itinerary",
    text: "Export and share your itinerary with others.",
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
      {topic !== "itinerary" && <TipSection title="Map" tips={mapTips} />}
      {topic !== "map" && (
        <TipSection title="Itinerary Planner" tips={itineraryTips} />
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
