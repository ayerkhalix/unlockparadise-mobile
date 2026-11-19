import { useMemo, useState } from "react";
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon, type IconName } from "@/components/icon";
import type { PlaceDetail, PlaceSummary } from "@/lib/api/places";
import {
  destinationGuide,
  type GuideCategory,
  type GuideFact,
  type VisitKind,
} from "@/lib/media/destination-guide";
import type { GuideLine } from "@/lib/media/guide-text";
import { guideSurface, motion, radius, spacing, useAppTheme } from "@/theme";

const scenery: Record<GuideCategory, { art: number; icon: IconName }> = {
  "mountain-hikes": {
    art: require("../../../assets/traveler/scenes/mountain.svg"),
    icon: "hike",
  },
  islands: {
    art: require("../../../assets/traveler/scenes/beach.svg"),
    icon: "islands",
  },
  beaches: {
    art: require("../../../assets/destination/shoreline.svg"),
    icon: "beach",
  },
  waterfalls: {
    art: require("../../../assets/traveler/scenes/river.svg"),
    icon: "waterfall",
  },
  rivers: {
    art: require("../../../assets/destination/stream.svg"),
    icon: "river",
  },
  others: {
    art: require("../../../assets/destination/landmark.svg"),
    icon: "pin",
  },
  restaurants: {
    art: require("../../../assets/traveler/scenes/food.svg"),
    icon: "food",
  },
  coffee: {
    art: require("../../../assets/traveler/scenes/coffee.svg"),
    icon: "coffee",
  },
};
const factIcons: Record<GuideFact["kind"], IconName> = {
  hike: "hike",
  walk: "clock",
  difficulty: "difficulty",
  boatTime: "islands",
  boatFee: "fare",
  entryFee: "fare",
  guideFee: "fare",
  travel: "clock",
  transport: "transport",
};
const visitIcons: Record<VisitKind, IconName> = {
  access: "pin",
  jumpOff: "pin",
  boarding: "islands",
  guide: "person",
  tip: "info",
  transport: "transport",
};
const fadeIn = FadeIn.duration(motion.reveal).reduceMotion(ReduceMotion.System);

type OpenLink = (url: string) => void;

function transportIcon(value: string): IconName {
  if (/^boat$/i.test(value)) return "islands";
  if (/^hike$/i.test(value)) return "hike";
  return /\b(?:car|motorcycle|4x4)\b/i.test(value) ? "transport" : "compass";
}

function GuideRow({
  item,
  icon,
  openLink,
}: {
  item: GuideLine & { label?: string };
  icon: IconName;
  openLink: OpenLink;
}) {
  const { typography } = useAppTheme();
  const [link] = item.links;
  const singleLink = item.links.length === 1 ? link : undefined;
  const content = (
    <>
      <View accessible={false} style={styles.iconWell}>
        <Icon name={icon} color={guideSurface.accent} size={17} />
      </View>
      <View style={styles.rowText}>
        {item.label && (
          <Text style={{ ...typography.label, color: guideSurface.ink }}>
            {item.label}
          </Text>
        )}
        <Text
          style={{
            ...typography.body,
            color: singleLink ? guideSurface.accent : guideSurface.muted,
          }}
        >
          {item.text}
        </Text>
      </View>
      {singleLink && (
        <Icon name="external" color={guideSurface.accent} size={17} />
      )}
    </>
  );
  return singleLink ? (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={
        item.label ? `${item.label}, ${item.text}` : item.text
      }
      accessibilityHint="Opens the saved link"
      onPress={() => openLink(singleLink.url)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  ) : (
    <View>
      <View style={styles.row}>{content}</View>
      {item.links.map((reference) => (
        <Pressable
          key={reference.url}
          accessibilityRole="link"
          onPress={() => openLink(reference.url)}
          style={({ pressed }) => [styles.linkLine, pressed && styles.pressed]}
        >
          <Text style={[typography.label, styles.linkText]}>
            {reference.label}
          </Text>
          <Icon name="external" size={16} color={guideSurface.accent} />
        </Pressable>
      ))}
    </View>
  );
}

function GuideParagraphs({
  lines,
  openLink,
}: {
  lines: GuideLine[];
  openLink: OpenLink;
}) {
  const { typography } = useAppTheme();
  return (
    lines.length > 0 && (
      <View style={styles.paragraphs}>
        {lines.map((line, index) =>
          line.links.length > 0 ? (
            <GuideRow key={index} item={line} icon="info" openLink={openLink} />
          ) : (
            <Text
              key={index}
              selectable
              style={{ ...typography.body, color: guideSurface.muted }}
            >
              {line.text}
            </Text>
          ),
        )}
      </View>
    )
  );
}

function QuickFacts({
  facts,
  openLink,
}: {
  facts: GuideFact[];
  openLink: OpenLink;
}) {
  const { typography } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const linked = facts.some((fact) => fact.links.length > 0);
  const columns =
    linked || width < 340 || fontScale >= 1.55
      ? 1
      : width < 390 || fontScale >= 1.2
        ? 2
        : 3;
  if (!facts.length) return null;
  // Avoid leaving a wide transport value alone beneath three short facts.
  const rowWidth = columns === 3 && facts.length === 4 ? 2 : columns;
  const rows = Array.from(
    { length: Math.ceil(facts.length / rowWidth) },
    (_, index) => facts.slice(index * rowWidth, (index + 1) * rowWidth),
  );
  return (
    <Animated.View entering={fadeIn} style={styles.factGrid}>
      {rows.map((row, index) => (
        <View key={index} style={styles.factRow}>
          {row.map((fact, factIndex) => {
            const [link] = fact.links;
            const icon =
              fact.kind === "transport"
                ? transportIcon(fact.text)
                : factIcons[fact.kind];
            if (link)
              return (
                <View style={styles.fact} key={factIndex}>
                  <GuideRow item={fact} icon={icon} openLink={openLink} />
                </View>
              );
            return (
              <View key={factIndex} style={styles.fact}>
                <Icon name={icon} color={guideSurface.accent} size={20} />
                <Text
                  style={{ ...typography.bodyStrong, color: guideSurface.ink }}
                >
                  {fact.text}
                </Text>
                <Text style={[typography.caption, styles.factLabel]}>
                  {fact.label}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
    </Animated.View>
  );
}

function Accent({
  source,
  location,
}: {
  source: number;
  location: "heading" | "highlights";
}) {
  return (
    <Image
      source={source}
      contentFit="contain"
      contentPosition={{ left: "100%", top: "100%" }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[
        styles.scene,
        location === "highlights"
          ? styles.highlightsScene
          : styles.headingScene,
      ]}
    />
  );
}

export function DestinationOverview({
  place,
  detail,
  category,
}: {
  place: PlaceSummary;
  detail?: PlaceDetail["place_details"];
  category?: GuideCategory;
}) {
  const { typography } = useAppTheme();
  const guide = useMemo(
    () => destinationGuide(place, detail, category),
    [place, detail, category],
  );
  const [linkError, setLinkError] = useState(false);
  const art = category ? scenery[category] : undefined;
  const headingAccent = art && !guide.highlights.length;
  async function openLink(url: string) {
    setLinkError(false);
    try {
      await Linking.openURL(url);
    } catch {
      setLinkError(true);
    }
  }

  return (
    <View style={styles.overview}>
      <View style={styles.about}>
        {headingAccent && <Accent source={art.art} location="heading" />}
        <EditorialTitle
          accessibilityRole="header"
          size="section"
          color={guideSurface.ink}
        >
          About {place.title}
        </EditorialTitle>
        <GuideParagraphs lines={guide.about} openLink={openLink} />
      </View>
      {guide.socialLinks.length > 0 && (
        <View style={styles.social}>
          {guide.socialLinks.map((item, index) => (
            <View key={index} style={index > 0 && styles.divider}>
              <GuideRow
                item={item}
                icon={item.label === "Instagram" ? "photos" : "person"}
                openLink={openLink}
              />
            </View>
          ))}
        </View>
      )}
      <QuickFacts facts={guide.facts} openLink={openLink} />
      {(guide.visit.length > 0 || guide.notes.length > 0) && (
        <View style={styles.visit}>
          <View style={styles.visitHeader}>
            <EditorialTitle
              accessibilityRole="header"
              size="card"
              color={guideSurface.ink}
            >
              Before you go
            </EditorialTitle>
          </View>
          <View style={styles.visitContent}>
            {guide.visit.map((item, index) => (
              <View key={index} style={index > 0 && styles.divider}>
                <GuideRow
                  item={item}
                  icon={
                    item.kind === "transport"
                      ? transportIcon(item.text)
                      : visitIcons[item.kind]
                  }
                  openLink={openLink}
                />
              </View>
            ))}
            {guide.notes.length > 0 && (
              <View
                style={[styles.notes, guide.visit.length > 0 && styles.divider]}
              >
                <GuideParagraphs lines={guide.notes} openLink={openLink} />
              </View>
            )}
          </View>
        </View>
      )}
      {guide.credits.map((item, index) => (
        <GuideRow key={index} item={item} icon="person" openLink={openLink} />
      ))}
      {guide.highlights.length > 0 && (
        <View style={styles.highlights}>
          {art && <Accent source={art.art} location="highlights" />}
          <EditorialTitle
            size="card"
            accessibilityRole="header"
            color={guideSurface.ink}
          >
            At this destination
          </EditorialTitle>
          <View style={styles.highlightList}>
            {guide.highlights.map((item, index) =>
              item.links.length > 0 ? (
                <GuideRow
                  key={index}
                  item={item}
                  icon={art?.icon ?? "star"}
                  openLink={openLink}
                />
              ) : (
                <View key={index} style={styles.highlight}>
                  <Icon
                    name={art?.icon ?? "star"}
                    color={guideSurface.accent}
                    size={17}
                  />
                  <Text style={[typography.body, styles.highlightText]}>
                    {item.text}
                  </Text>
                </View>
              ),
            )}
          </View>
        </View>
      )}
      {linkError && (
        <Text
          accessibilityRole="alert"
          style={{ ...typography.body, color: guideSurface.danger }}
        >
          This link couldn’t open. Try again when a browser or maps app is
          available.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overview: { gap: spacing.lg },
  about: { gap: spacing.sm, justifyContent: "center", overflow: "hidden" },
  paragraphs: { gap: spacing.sm },
  factGrid: { gap: spacing.sm },
  factRow: { flexDirection: "row", alignItems: "stretch", gap: spacing.sm },
  fact: {
    flex: 1,
    minWidth: 0,
    backgroundColor: guideSurface.quiet,
    borderColor: guideSurface.line,
    borderWidth: 1,
    borderRadius: radius.control,
    padding: spacing.md,
    gap: spacing.xs,
  },
  factLabel: { color: guideSurface.muted, marginTop: "auto" },
  visit: {
    backgroundColor: guideSurface.paper,
    borderColor: guideSurface.line,
    borderWidth: 1,
    borderRadius: radius.card,
    overflow: "hidden",
  },
  visitHeader: {
    backgroundColor: guideSurface.mint,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  visitContent: { paddingHorizontal: spacing.md },
  divider: {
    borderTopColor: guideSurface.line,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  row: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  rowText: { flex: 1, minWidth: 0 },
  iconWell: {
    backgroundColor: guideSurface.mint,
    padding: spacing.sm,
    borderRadius: radius.pill,
    alignSelf: "center",
  },
  social: {
    borderWidth: 1,
    borderColor: guideSurface.line,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
  },
  pressed: { opacity: 0.64 },
  linkLine: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  linkText: { flex: 1, color: guideSurface.accent },
  notes: { paddingVertical: spacing.md },
  highlights: {
    backgroundColor: guideSurface.quiet,
    borderRadius: radius.card,
    overflow: "hidden",
    padding: spacing.md,
    gap: spacing.sm,
  },
  highlightList: { gap: spacing.xs },
  highlight: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  highlightText: { flex: 1, color: guideSurface.ink },
  scene: {
    position: "absolute",
    right: 0,
    bottom: 0,
    height: "100%",
    width: "48%",
    maxWidth: 185,
  },
  highlightsScene: { opacity: 0.26 },
  headingScene: { opacity: 0.26, width: "36%", maxWidth: 130 },
});
