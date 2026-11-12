import { router, useIsFocused } from "expo-router";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme, spacing, typography, radius } from "@/theme";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { PublicPhoto } from "@/components/public-photo";
import { useMapCatalog } from "@/features/places/queries";
import { useAccount } from "@/lib/query/provider";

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
  const { identity, restoring, verifiedOwner, premium } = useAccount();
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
      {cover && (
        <View
          style={{
            aspectRatio: 2.35,
            backgroundColor: colors.raised,
            borderRadius: radius.card,
            overflow: "hidden",
          }}
        >
          {focused && (
            <PublicPhoto
              source={cover.image}
              sourceAspectRatio={cover.imageAspectRatio}
              label={cover.name + " in Palawan"}
              width={width - 2 * spacing.page}
              aspectRatio={2.35}
            />
          )}
        </View>
      )}
      <Text style={{ ...typography.body, color: colors.muted }}>
        {restoring
          ? "Checking your session…"
          : !identity
            ? "Sign in to check your Explorer+ access."
            : !verifiedOwner
              ? "Check your account access in Profile."
              : !premium
                ? "This feature requires Explorer+."
                : description}
      </Text>
      {!identity && !restoring && (
        <Action label="Sign in" onPress={() => router.push("/sign-in")} />
      )}
      <Action
        label="Explore Palawan"
        variant="secondary"
        trailingIcon="arrow"
        style={{ alignSelf: "flex-start" }}
        onPress={() => router.navigate("/")}
      />
    </ScrollView>
  );
}
