import { router, useIsFocused } from "expo-router";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme, spacing, typography, radius } from "@/theme";
import { Icon } from "@/components/icon";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { PublicPhoto } from "@/components/public-photo";
import { useMapCatalog } from "@/features/places/queries";

export function PhaseScreen({
  title,
  description,
  icon = "trips",
}: {
  title: string;
  description: string;
  icon?: "trips" | "saved";
}) {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { data } = useMapCatalog();
  const cover = data?.categories.find(
    (item) => item.slug === (icon === "trips" ? "islands" : "beaches"),
  );
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{
        padding: spacing.page,
        paddingTop: insets.top + spacing.page,
        gap: spacing.lg,
        paddingBottom: spacing.xxl,
      }}
    >
      <EditorialTitle accessibilityRole="header" size="display">
        {title}
      </EditorialTitle>
      <View
        style={{
          borderRadius: radius.card,
          backgroundColor: colors.surface,
          overflow: "hidden",
        }}
      >
        {cover && (
          <View style={{ aspectRatio: 1.8, backgroundColor: colors.raised }}>
            {focused && (
              <PublicPhoto
                source={cover.image}
                sourceAspectRatio={cover.imageAspectRatio}
                label={cover.name + " in Palawan"}
                width={width - 2 * spacing.page}
                aspectRatio={1.8}
              />
            )}
          </View>
        )}
        <View style={{ gap: spacing.md, padding: spacing.page }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
            }}
          >
            <Icon name={icon} color={colors.accent} size={21} />
            <EditorialTitle size="section" style={{ flex: 1 }}>
              {icon === "trips"
                ? "Plan your Palawan escape"
                : "Keep your discoveries close"}
            </EditorialTitle>
          </View>
          <Text style={{ ...typography.body, color: colors.muted }}>
            {description}
          </Text>
          <Action
            label="Explore Palawan"
            trailingIcon="arrow"
            onPress={() => router.navigate("/")}
          />
        </View>
      </View>
    </ScrollView>
  );
}
