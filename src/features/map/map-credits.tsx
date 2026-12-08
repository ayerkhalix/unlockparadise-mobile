import { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { brand, palette, spacing, useAppTheme } from "@/theme";

const sources = [
  { label: "© Mapbox", url: "https://www.mapbox.com/" },
  { label: "© OpenStreetMap", url: "https://www.openstreetmap.org/copyright" },
  { label: "© Maxar", url: "https://www.maxar.com/" },
];

export function MapCredits({
  bottom,
  feedbackUrl,
}: {
  bottom: number;
  feedbackUrl: () => string;
}) {
  const { typography } = useAppTheme();
  const [linkError, setLinkError] = useState(false);
  function open(url: string) {
    setLinkError(false);
    void Linking.openURL(url).catch(() => setLinkError(true));
  }

  return (
    <View pointerEvents="box-none" style={[styles.position, { bottom }]}>
      {linkError && (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.caption, styles.error]}
        >
          Couldn’t open the map link.
        </Text>
      )}
      <View style={styles.links}>
        {sources.map(({ label, url }) => (
          <Pressable
            key={url}
            accessibilityRole="link"
            onPress={() => open(url)}
            style={styles.link}
          >
            <Text style={[typography.caption, styles.label]}>{label}</Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="link"
          onPress={() => open(feedbackUrl())}
          style={styles.link}
        >
          <Text style={[typography.caption, styles.label]}>
            Improve this map
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  position: {
    position: "absolute",
    left: spacing.md,
    right: spacing.xxl + spacing.lg,
    alignItems: "flex-start",
  },
  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderRadius: spacing.xs,
    backgroundColor: brand.mapOcean,
  },
  link: {
    justifyContent: "center",
    paddingHorizontal: spacing.xs,
    minHeight: 24,
  },
  label: {
    color: palette.dark.text,
    fontSize: 11,
    lineHeight: 15,
  },
  error: {
    backgroundColor: brand.mapOcean,
    color: palette.dark.text,
    paddingHorizontal: spacing.xs,
  },
});
