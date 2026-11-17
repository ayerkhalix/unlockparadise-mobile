import { ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { ProfileAvatar } from "./avatar";
import { CollectionCard } from "@/features/saved/collection-card";
import { useCollection } from "@/features/saved/collection-queries";
import { interestLabels, travelerTitle } from "@/lib/api/traveler";
import { useAccount } from "@/lib/query/provider";
import { brand, radius, spacing, typography, useAppTheme } from "@/theme";
import { useProfileWrite, useTraveler } from "./profile-queries";

const labels = { bucketlist: "Bucketlist", portfolio: "Portfolio" } as const;

export function MemberProfile() {
  const { colors } = useAppTheme();
  const { profile, premium } = useAccount();
  const traveler = useTraveler();
  const bucket = useCollection("bucketlist", premium);
  const portfolio = useCollection("portfolio", premium);
  const update = useProfileWrite();
  const likes = traveler.isError ? [] : (traveler.data?.interests ?? []);
  const featured =
    premium && profile?.data.featured_place_id
      ? [bucket, portfolio]
          .filter((query) => !query.isError)
          .flatMap((query) => query.data?.data ?? [])
          .find(
            (entry) =>
              entry.place && entry.place_id === profile.data.featured_place_id,
          )
      : undefined;
  return (
    <>
      <View
        style={{
          padding: spacing.page,
          backgroundColor: colors.surface,
          borderRadius: radius.sheet,
          gap: spacing.md,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.page,
          }}
        >
          <View style={{ alignItems: "center" }}>
            <ProfileAvatar size={76} />
            <View
              style={{
                marginTop: -7,
                borderRadius: radius.pill,
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.xs,
                backgroundColor: premium ? brand.goldWash : brand.explorer,
              }}
            >
              <Text
                style={{
                  ...typography.caption,
                  fontWeight: "700",
                  color: premium ? brand.goldInk : brand.photoInk,
                }}
              >
                {premium ? "Explorer+" : "Explorer"}
              </Text>
            </View>
          </View>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <EditorialTitle size="title" accessibilityRole="header">
              {profile?.data.display_name}
            </EditorialTitle>
            {!!likes.length && (
              <Text style={{ ...typography.caption, color: colors.muted }}>
                Likes: {likes.map((key) => interestLabels[key]).join(", ")}
              </Text>
            )}
          </View>
        </View>
        {!!likes.length && (
          <Animated.View
            key={travelerTitle(likes)}
            entering={FadeIn.duration(275).reduceMotion(ReduceMotion.System)}
            style={{
              backgroundColor: colors.raised,
              padding: spacing.md,
              borderRadius: radius.control,
            }}
          >
            <EditorialTitle size="card" color={colors.accent}>
              {travelerTitle(likes)}
            </EditorialTitle>
          </Animated.View>
        )}
        {traveler.isError && (
          <Action
            label="Retry traveler identity"
            variant="quiet"
            onPress={() => void traveler.refetch()}
          />
        )}
        <Action
          label="View map"
          trailingIcon="arrow"
          onPress={() => router.navigate("/")}
        />
      </View>
      <View style={{ gap: spacing.sm }}>
        <Text
          accessibilityRole="header"
          style={{ ...typography.label, color: colors.muted }}
        >
          Membership
        </Text>
        <Text style={{ ...typography.body, color: colors.text }}>
          {premium ? "Explorer+ is active" : "Explorer"}
        </Text>
        <Action
          label="Membership details"
          variant="secondary"
          align="leading"
          trailingIcon="chevron"
          onPress={() => router.push("/membership-details")}
        />
        <Action
          label="Account settings"
          variant="secondary"
          align="leading"
          trailingIcon="chevron"
          onPress={() => router.push("/account-settings")}
        />
        <Action
          label={
            likes.length
              ? "Traveler preferences"
              : "Discover your traveler identity"
          }
          variant="quiet"
          onPress={() => router.push("/traveler-preferences")}
        />
      </View>
      {featured && (
        <View style={{ gap: spacing.sm }}>
          <EditorialTitle size="section" accessibilityRole="header">
            Featured place
          </EditorialTitle>
          <CollectionCard
            item={featured}
            busy={update.busy}
            removeLabel="Remove featured place"
            onRemove={() => void update.save({ featured_place_id: null })}
          />
          {!!update.error && (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              {update.error}
            </Text>
          )}
        </View>
      )}
      {premium &&
        (["bucketlist", "portfolio"] as const).map((kind) => {
          const query = kind === "bucketlist" ? bucket : portfolio;
          const count = query.isError ? undefined : query.data?.data.length;
          const rows = query.isError
            ? []
            : (query.data?.data.filter(({ place }) => place).slice(0, 6) ?? []);
          return (
            <View key={kind} style={{ gap: spacing.sm }}>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <EditorialTitle size="section" accessibilityRole="header">
                  {labels[kind]}
                </EditorialTitle>
                {count !== undefined && (
                  <Text style={{ ...typography.caption, color: colors.muted }}>
                    {count}{" "}
                    {kind === "bucketlist" ? "Bucketlisted" : "In Portfolio"}
                  </Text>
                )}
              </View>
              {!!rows.length && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: spacing.md }}
                >
                  {rows.map((item) => (
                    <CollectionCard compact key={item.place_id} item={item} />
                  ))}
                </ScrollView>
              )}
              <Action
                label={`View ${labels[kind]}`}
                variant="quiet"
                trailingIcon="chevron"
                onPress={() =>
                  router.navigate({
                    pathname: "/saved",
                    params: { collection: kind },
                  })
                }
              />
            </View>
          );
        })}
    </>
  );
}
