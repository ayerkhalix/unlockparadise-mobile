import { ScrollView, Text, View, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/query/provider";
import { mapMetadataSchema } from "@/lib/api/contracts";
import { useAppTheme, spacing, typography, radius } from "@/theme";
import { Action } from "@/components/action";

export function MapFoundation() {
  const { colors } = useAppTheme();
  const catalog = useQuery({
    queryKey: ["public", "map-metadata"],
    queryFn: ({ signal }) =>
      api.get("/api/v1/maps/", mapMetadataSchema, { signal }),
  });
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        padding: spacing.page,
        gap: spacing.lg,
        paddingBottom: spacing.xxl,
      }}
    >
      <View style={{ gap: spacing.sm }}>
        <Text
          accessibilityRole="header"
          style={{ ...typography.title, color: colors.text }}
        >
          Palawan, at your pace.
        </Text>
        <Text style={{ ...typography.body, color: colors.muted }}>
          The side of Palawan they don’t tell you.
        </Text>
      </View>
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          borderCurve: "continuous",
          overflow: "hidden",
        }}
      >
        <Image
          source={require("../../../assets/brand/palawan.svg")}
          accessibilityLabel="Illustrated overview of Palawan"
          style={{ height: 250, width: "100%" }}
          contentFit="contain"
        />
        <View style={{ padding: spacing.page, gap: spacing.sm }}>
          <Text style={{ ...typography.label, color: colors.gold }}>
            Map preview
          </Text>
          <Text style={{ ...typography.body, color: colors.text }}>
            Interactive exploration is coming in the next build.
          </Text>
        </View>
      </View>
      <View style={{ gap: spacing.md }}>
        <Text
          accessibilityRole="header"
          style={{ ...typography.section, color: colors.text }}
        >
          Across the island
        </Text>
        {!catalog.data && catalog.isPending && (
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Loading regions"
            style={{ gap: spacing.sm }}
          >
            <ActivityIndicator color={colors.accent} />
            <Text style={{ ...typography.body, color: colors.muted }}>
              {catalog.isPaused
                ? "You’re offline. Connect to load the regions."
                : "Loading Palawan’s regions…"}
            </Text>
          </View>
        )}
        {catalog.isError && (
          <View role="alert" style={{ gap: spacing.md }}>
            <Text style={{ ...typography.body, color: colors.muted }}>
              {catalog.data
                ? "The latest regions couldn’t refresh. Your previous view is still here."
                : "The regions couldn’t load. Check your connection and try again."}
            </Text>
            <Action
              label="Try again"
              onPress={() => {
                void catalog.refetch();
              }}
              busy={catalog.isFetching}
            />
          </View>
        )}
        {catalog.data && !catalog.data.areas.length && (
          <Text style={{ ...typography.body, color: colors.muted }}>
            No regions are available right now.
          </Text>
        )}
        {catalog.data?.areas.map((area) => (
          <View
            key={area.slug}
            style={{
              borderBottomWidth: 1,
              borderBottomColor: colors.line,
              paddingVertical: spacing.md,
              gap: spacing.xs,
            }}
          >
            <Text
              style={{
                ...typography.body,
                fontWeight: "600",
                color: colors.text,
              }}
            >
              {area.name}
            </Text>
            <Text style={{ ...typography.caption, color: colors.muted }}>
              {Object.keys(catalog.data.availability[area.slug] || {}).length}{" "}
              destination categories
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
