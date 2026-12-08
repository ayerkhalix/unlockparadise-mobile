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
import Animated, {
  FadeIn,
  LinearTransition,
  ReduceMotion,
} from "react-native-reanimated";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon, type IconName } from "@/components/icon";
import type { PlaceDetail, PlaceSummary } from "@/lib/api/places";
import {
  destinationGuide,
  savedMapAction,
  type GuideCategory,
  type GuideFact,
  type VisitKind,
} from "@/lib/media/destination-guide";
import type { GuideLine } from "@/lib/media/guide-text";
import { guideSurface, motion, radius, spacing, useAppTheme } from "@/theme";
import { assetIcon, transportIcon } from "./travel-icons";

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
const introTransition = LinearTransition.duration(motion.reveal).reduceMotion(
  ReduceMotion.System,
);

type OpenLink = (url: string) => void;

function GuideRow({
  item,
  icon,
  openLink,
  displayText = item.text,
}: {
  item: GuideLine & { label?: string };
  icon: IconName;
  openLink: OpenLink;
  displayText?: string;
}) {
  const { typography, surface, styles } = useGuideStyles();
  const [link] = item.links;
  const singleLink = item.links.length === 1 ? link : undefined;
  const content = (
    <>
      <View accessible={false} style={styles.iconWell}>
        <Icon name={icon} color={surface.accent} size={17} />
      </View>
      <View style={styles.rowText}>
        {item.label && (
          <Text style={{ ...typography.label, color: surface.ink }}>
            {item.label}
          </Text>
        )}
        <Text
          style={{
            ...typography.body,
            color: singleLink ? surface.accent : surface.muted,
          }}
        >
          {displayText}
        </Text>
      </View>
      {singleLink && <Icon name="external" color={surface.accent} size={17} />}
    </>
  );
  return singleLink ? (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={
        item.label ? `${item.label}, ${displayText}` : displayText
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
          <Icon name="external" size={16} color={surface.accent} />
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
  const { typography, surface, styles } = useGuideStyles();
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
              style={{ ...typography.body, color: surface.muted }}
            >
              {line.text}
            </Text>
          ),
        )}
      </View>
    )
  );
}

function GuideIntro({
  lines,
  openLink,
}: {
  lines: GuideLine[];
  openLink: OpenLink;
}) {
  const { typography, surface, styles } = useGuideStyles();
  const { width, fontScale } = useWindowDimensions();
  const [expanded, setExpanded] = useState(false);
  if (!lines.length) return null;
  const intro = lines
    .slice(0, 2)
    .map(({ text }) => text)
    .join("\n\n");
  const budget = Math.floor((width - 2 * spacing.page) / (8 * fontScale)) * 4;
  const expandable =
    lines.length > 2 ||
    intro.length > budget ||
    (lines.length === 2 && intro.length > budget * 0.65);
  return (
    <Animated.View layout={introTransition} style={styles.intro}>
      {expandable && !expanded ? (
        <Text
          numberOfLines={4}
          style={{ ...typography.body, color: surface.muted }}
        >
          {intro}
        </Text>
      ) : (
        <GuideParagraphs lines={lines} openLink={openLink} />
      )}
      {expandable && (
        <Pressable
          accessibilityRole="button"
          aria-expanded={expanded}
          onPress={() => setExpanded((visible) => !visible)}
          style={({ pressed }) => [styles.readMore, pressed && styles.pressed]}
        >
          <Text style={{ ...typography.label, color: surface.accent }}>
            {expanded ? "Read less" : "Read more"}
          </Text>
          <View style={expanded && styles.flip}>
            <Icon name="down" size={17} color={surface.accent} />
          </View>
        </Pressable>
      )}
    </Animated.View>
  );
}

function QuickFacts({
  facts,
  openLink,
}: {
  facts: GuideFact[];
  openLink: OpenLink;
}) {
  const { typography, surface, styles } = useGuideStyles();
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
              <View
                key={factIndex}
                style={[styles.fact, row.length === 1 && styles.wideFact]}
              >
                <Icon name={icon} color={surface.accent} size={20} />
                <View style={styles.factText}>
                  <Text style={[typography.section, styles.factValue]}>
                    {fact.text}
                  </Text>
                  <Text style={[typography.caption, styles.factLabel]}>
                    {fact.label}
                  </Text>
                </View>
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
  const { scheme, styles } = useGuideStyles();
  return (
    <Image
      source={source}
      contentFit="contain"
      contentPosition={{ left: "100%", top: "100%" }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[
        location === "highlights"
          ? styles.highlightsScene
          : styles.headingScene,
        { opacity: scheme === "dark" ? 0.74 : 0.54 },
      ]}
    />
  );
}

export function DestinationOverview({
  place,
  detail,
  category,
  display,
}: {
  place: PlaceSummary;
  detail?: PlaceDetail["place_details"];
  category?: GuideCategory;
  display?: Record<string, boolean>;
}) {
  const { typography, surface, styles } = useGuideStyles();
  const { width, fontScale } = useWindowDimensions();
  const guide = useMemo(
    () => destinationGuide(place, detail, category, display),
    [place, detail, category, display],
  );
  const [linkError, setLinkError] = useState(false);
  const art = category ? scenery[category] : undefined;
  const showArt = Boolean(art) && width >= 360 && fontScale < 1.45;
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
      {guide.highlights.length > 0 && (
        <View style={styles.highlights}>
          {art && showArt && <Accent source={art.art} location="highlights" />}
          <EditorialTitle
            size="card"
            accessibilityRole="header"
            color={surface.ink}
          >
            At this destination
          </EditorialTitle>
          <View
            style={[
              styles.highlightList,
              art && showArt && styles.highlightSpacing,
            ]}
          >
            {guide.highlights.map((item, index) =>
              item.links.length > 0 ? (
                <GuideRow
                  key={index}
                  item={item}
                  icon={assetIcon(item.text, art?.icon ?? "star")}
                  openLink={openLink}
                />
              ) : (
                <View key={index} style={styles.highlight}>
                  <Icon
                    name={assetIcon(item.text, art?.icon ?? "star")}
                    color={surface.accent}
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
      <View style={styles.about}>
        <View style={styles.aboutHeading}>
          <EditorialTitle
            accessibilityRole="header"
            size="section"
            color={surface.ink}
            style={styles.title}
          >
            About {place.title}
          </EditorialTitle>
          {headingAccent && showArt && (
            <Accent source={art.art} location="heading" />
          )}
        </View>
        <GuideIntro key={place.id} lines={guide.about} openLink={openLink} />
      </View>
      {guide.socialLinks.length > 0 && (
        <View style={styles.socialBlock}>
          <EditorialTitle
            size="card"
            accessibilityRole="header"
            color={surface.ink}
          >
            Connect with this place
          </EditorialTitle>
          <View style={styles.social}>
            {guide.socialLinks.map((item, index) => (
              <View key={index} style={index > 0 && styles.divider}>
                <GuideRow
                  item={item}
                  icon={item.label === "Instagram" ? "camera" : "person"}
                  openLink={openLink}
                />
              </View>
            ))}
          </View>
        </View>
      )}
      <QuickFacts
        facts={guide.facts.filter((fact) => !isTravelFact(fact)).slice(0, 4)}
        openLink={openLink}
      />
      {[
        ["Opening hours", detail?.guide_facts?.hours],
        [
          "Weekday crowd",
          display?.weekdays_crowd === false ? undefined : detail?.weekday_crowd,
        ],
        [
          "Weekend crowd",
          display?.weekends_crowd === false ? undefined : detail?.weekend_crowd,
        ],
      ]
        .filter(([, value]) => value?.trim())
        .map(([label, value]) => (
          <View key={label} style={{ gap: spacing.xs }}>
            <Text style={{ ...typography.labelStrong, color: surface.ink }}>
              {label}
            </Text>
            <Text style={{ ...typography.body, color: surface.muted }}>
              {value}
            </Text>
          </View>
        ))}
      {guide.facts
        .filter((fact) => !isTravelFact(fact))
        .slice(4)
        .map((item, index) => (
          <GuideRow
            key={index}
            item={item}
            icon={factIcons[item.kind]}
            openLink={openLink}
          />
        ))}
      {guide.credits.map((item, index) => (
        <GuideRow key={index} item={item} icon="person" openLink={openLink} />
      ))}
      {linkError && (
        <Text
          accessibilityRole="alert"
          style={{ ...typography.body, color: surface.danger }}
        >
          This link couldn’t open. Try again when a browser or maps app is
          available.
        </Text>
      )}
    </View>
  );
}

function makeStyles(surface: (typeof guideSurface)[keyof typeof guideSurface]) {
  return StyleSheet.create({
    overview: { gap: spacing.page },
    about: { gap: spacing.sm, justifyContent: "center", overflow: "hidden" },
    aboutHeading: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
    },
    title: { flex: 1, minWidth: 0 },
    intro: { gap: spacing.xs },
    readMore: {
      minHeight: 44,
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
    },
    flip: { transform: [{ rotate: "180deg" }] },
    paragraphs: { gap: spacing.sm },
    factGrid: { gap: spacing.sm },
    factRow: { flexDirection: "row", alignItems: "stretch", gap: spacing.sm },
    fact: {
      flex: 1,
      minWidth: 0,
      backgroundColor: surface.quiet,
      borderColor: surface.line,
      borderWidth: 1,
      borderRadius: radius.control,
      padding: spacing.md,
      gap: spacing.xs,
    },
    wideFact: { flexDirection: "row", alignItems: "center", gap: spacing.md },
    factText: { flexGrow: 1, flexShrink: 1, minWidth: 0, gap: spacing.xs },
    factValue: {
      color: surface.ink,
      fontSize: 18,
      lineHeight: 23,
      fontVariant: ["tabular-nums"],
    },
    factLabel: { color: surface.muted, marginTop: "auto" },
    visit: {
      backgroundColor: surface.paper,
      borderColor: surface.line,
      borderWidth: 1,
      borderRadius: radius.card,
      overflow: "hidden",
    },
    visitContent: { paddingHorizontal: spacing.md },
    divider: {
      borderTopColor: surface.line,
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
      backgroundColor: surface.raised,
      padding: spacing.sm,
      borderRadius: radius.pill,
      alignSelf: "center",
    },
    socialBlock: { gap: spacing.sm },
    social: {
      backgroundColor: surface.quiet,
      borderWidth: 1,
      borderColor: surface.line,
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
    linkText: { flex: 1, color: surface.accent },
    notes: { paddingVertical: spacing.md },
    highlights: {
      backgroundColor: surface.quiet,
      borderRadius: radius.card,
      overflow: "hidden",
      padding: spacing.md,
      gap: spacing.sm,
    },
    highlightList: { gap: spacing.xs },
    highlightSpacing: { paddingRight: 92 },
    highlight: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
    highlightText: { flex: 1, color: surface.ink },
    highlightsScene: {
      position: "absolute",
      right: 0,
      bottom: 0,
      height: "100%",
      width: "48%",
      maxWidth: 185,
    },
    headingScene: { width: 110, height: 49, flexShrink: 0 },
  });
}

const themedStyles = {
  light: makeStyles(guideSurface.light),
  dark: makeStyles(guideSurface.dark),
};

function isTravelFact(fact: GuideFact) {
  return fact.kind === "travel" || fact.kind === "transport";
}

export function DestinationTravelNotes({
  place,
  detail,
  category,
  display,
}: {
  place: PlaceSummary;
  detail: PlaceDetail["place_details"];
  category?: GuideCategory;
  display?: Record<string, boolean>;
}) {
  const { typography, surface, styles } = useGuideStyles();
  const [linkError, setLinkError] = useState(false);
  const guide = useMemo(
    () => destinationGuide(place, detail, category, display),
    [place, detail, category, display],
  );
  const facts = guide.facts.filter(isTravelFact);
  if (!facts.length && !guide.visit.length && !guide.notes.length) return null;
  function openLink(url: string) {
    setLinkError(false);
    void Linking.openURL(url).catch(() => setLinkError(true));
  }
  return (
    <View style={{ gap: spacing.sm }}>
      <QuickFacts facts={facts} openLink={openLink} />
      {(guide.visit.length > 0 || guide.notes.length > 0) && (
        <View style={[styles.visit, styles.visitContent]}>
          {guide.visit.map((item, index) => (
            <View key={index} style={index > 0 && styles.divider}>
              <GuideRow
                item={item}
                icon={
                  item.kind === "transport"
                    ? transportIcon(item.text)
                    : visitIcons[item.kind]
                }
                displayText={savedMapAction(item)}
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
      )}
      {linkError && (
        <Text
          accessibilityRole="alert"
          style={{ ...typography.caption, color: surface.danger }}
        >
          This link couldn’t open.
        </Text>
      )}
    </View>
  );
}

function useGuideStyles() {
  const { scheme, typography } = useAppTheme();
  return {
    scheme,
    typography,
    surface: guideSurface[scheme],
    styles: themedStyles[scheme],
  };
}
