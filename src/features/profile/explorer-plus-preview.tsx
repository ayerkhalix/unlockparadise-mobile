import { Image } from "expo-image";
import { useRouter } from "expo-router";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { ExplorerPlusBadge } from "@/components/explorer-plus-badge";
import { Icon, type IconName } from "@/components/icon";
import { PhotoShade } from "@/components/photo-shade";
import { brand, radius, spacing, useAppTheme } from "@/theme";
import { MembershipComparison } from "./membership-comparison";

const coast = require("../../../assets/feature-previews/canigaran-beach.webp");
const river = require("../../../assets/feature-previews/calampinay-river-lagoon.webp");
const exampleStops: { time: string; title: string; icon: IconName }[] = [
  { time: "Morning", title: "Canigaran Beach", icon: "beach" },
  { time: "Afternoon", title: "Coffee in town", icon: "coffee" },
];
const exampleDestinations = [
  { title: "Canigaran Beach", source: coast },
  { title: "Calampinay River Lagoon", source: river },
];
const features = {
  itineraries: {
    title: "Plan a day in Palawan",
    message: "Arrange your stops, times, and trip notes in one place.",
  },
  bucketlist: {
    title: "Keep your next trip in sight",
    message: "Save the places you want to come back to.",
  },
  portfolio: {
    title: "Look back on your travels",
    message: "See the destinations you’ve visited in one place.",
  },
} as const;

function ItineraryExample() {
  const { colors, typography } = useAppTheme();
  return (
    <View
      style={[
        styles.example,
        { backgroundColor: colors.surface, borderColor: colors.line },
      ]}
    >
      <View style={styles.itineraryCover}>
        <Image
          source={coast}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={{ top: "62%", left: "50%" }}
          accessible={false}
        />
        <PhotoShade />
        <Text style={{ ...typography.captionStrong, color: brand.photoPanel }}>
          Sample itinerary
        </Text>
        <EditorialTitle size="section" color={brand.photoPanel}>
          A day by the coast
        </EditorialTitle>
      </View>
      <View style={{ paddingHorizontal: spacing.md }}>
        {exampleStops.map(({ time, title, icon }, index) => (
          <View
            key={time}
            style={{
              minHeight: 58,
              paddingVertical: spacing.sm,
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.md,
              borderTopWidth: index ? StyleSheet.hairlineWidth : 0,
              borderTopColor: colors.line,
            }}
          >
            <View style={[styles.stopIcon, { backgroundColor: colors.raised }]}>
              <Icon name={icon} size={17} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ ...typography.caption, color: colors.muted }}>
                {time}
              </Text>
              <Text style={{ ...typography.labelStrong, color: colors.text }}>
                {title}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function CollectionExample({
  feature,
  singleColumn,
}: {
  feature: "bucketlist" | "portfolio";
  singleColumn: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const heading =
    feature === "bucketlist" ? "Sample Bucketlist" : "Sample Portfolio";
  return (
    <View
      style={[
        styles.example,
        {
          backgroundColor: colors.surface,
          borderColor: colors.line,
          padding: spacing.md,
          gap: spacing.md,
        },
      ]}
    >
      <View style={styles.row}>
        <Icon
          name={feature === "bucketlist" ? "bucket" : "photos"}
          color={colors.accent}
          size={19}
        />
        <Text
          style={{ ...typography.labelStrong, color: colors.text, flex: 1 }}
        >
          {heading}
        </Text>
      </View>
      <View
        style={{
          flexDirection: singleColumn ? "column" : "row",
          gap: spacing.sm,
        }}
      >
        {exampleDestinations.map(({ title, source }) => (
          <View
            key={title}
            style={{
              flex: singleColumn ? undefined : 1,
              minWidth: 0,
              gap: spacing.xs,
            }}
          >
            <Image
              source={source}
              style={{
                width: "100%",
                height: singleColumn ? 92 : 104,
                borderRadius: spacing.sm,
                backgroundColor: colors.raised,
              }}
              contentFit="cover"
              accessible={false}
            />
            <Text style={{ ...typography.captionStrong, color: colors.text }}>
              {title}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function ExplorerPlusPreview({
  feature,
  guest = false,
}: {
  feature: keyof typeof features | "collections";
  guest?: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const router = useRouter();
  const wideActions = width >= 365 && fontScale <= 1.17;
  const viewPlans = () => router.push("/membership-details");
  if (feature === "collections") {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Bucketlist and Portfolio, view Explorer+ plans"
        onPress={viewPlans}
        style={({ pressed }) => [
          styles.example,
          styles.row,
          {
            padding: spacing.md,
            backgroundColor: pressed ? colors.raised : colors.surface,
            borderColor: colors.line,
            gap: spacing.md,
          },
        ]}
      >
        <View
          style={[
            styles.stopIcon,
            { backgroundColor: brand.goldWash, borderRadius: radius.control },
          ]}
        >
          <Icon name="bucket" size={19} color={brand.goldInk} />
        </View>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <EditorialTitle size="card">
            Bucketlist &amp; Portfolio
          </EditorialTitle>
          <Text style={{ ...typography.caption, color: colors.muted }}>
            Save and revisit destinations with Explorer+.
          </Text>
        </View>
        <Icon name="chevron" color={colors.accent} size={18} />
      </Pressable>
    );
  }
  const { title, message } = features[feature];
  return (
    <View style={styles.feature}>
      <View style={{ gap: spacing.sm }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: spacing.sm,
          }}
        >
          <EditorialTitle
            size="section"
            accessibilityRole="header"
            style={{ flexShrink: 1 }}
          >
            {title}
          </EditorialTitle>
          <ExplorerPlusBadge />
        </View>
        <Text style={{ ...typography.body, color: colors.muted }}>
          {message}
        </Text>
      </View>
      {feature === "itineraries" ? (
        <ItineraryExample />
      ) : (
        <CollectionExample
          feature={feature}
          singleColumn={width < 320 || fontScale >= 1.5}
        />
      )}
      <MembershipComparison />
      <View
        style={{
          flexDirection: wideActions ? "row" : "column",
          gap: spacing.sm,
        }}
      >
        <Action
          label="View Explorer+ plans"
          trailingIcon="arrow"
          style={{ flex: wideActions ? 1 : undefined }}
          onPress={viewPlans}
        />
        {guest && (
          <Action
            label="Sign in"
            variant="quiet"
            onPress={() => router.push("/sign-in")}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  feature: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    gap: spacing.md,
  },
  example: {
    borderRadius: radius.card,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  itineraryCover: {
    minHeight: 124,
    justifyContent: "flex-end",
    backgroundColor: brand.photoInk,
    gap: spacing.xs,
    padding: spacing.md,
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  stopIcon: {
    minWidth: 38,
    minHeight: 38,
    padding: spacing.xs,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
  },
});
