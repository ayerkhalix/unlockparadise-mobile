import { useState } from "react";
import {
  FlatList,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { BrandHeader } from "@/components/brand-header";
import { RoundAction } from "@/components/round-action";
import { Icon } from "@/components/icon";
import { StatusPanel } from "@/components/status-panel";
import { ProfileAvatar } from "./avatar";
import { ProfileCollection } from "./profile-collection";
import { TravelerScenery } from "./traveler-scenery";
import { TravelerIdentityBadge } from "./traveler-identity-badge";
import { useCollection } from "@/features/saved/collection-queries";
import { interestLabels } from "@/lib/api/traveler";
import { resolveTravelerTheme, travelerThemes } from "@/lib/traveler-theme";
import { useAccount } from "@/lib/query/provider";
import { brand, radius, spacing, typography, useAppTheme } from "@/theme";
import { travelerMotifIcons } from "@/theme/traveler-badges";
import { useProfileWrite, useTraveler } from "./profile-queries";

export function MemberProfile() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const pageWidth = Math.min(width, 720);
  const stackCollectionTabs = width < 480 && fontScale >= 1.7;
  const { profile, premium } = useAccount();
  const traveler = useTraveler();
  const bucket = useCollection("bucketlist", premium);
  const portfolio = useCollection("portfolio", premium);
  const update = useProfileWrite();
  const [kind, setKind] = useState<"bucketlist" | "portfolio">("bucketlist");
  const [choosingFeature, setChoosingFeature] = useState(false);
  const likes = traveler.isError ? [] : (traveler.data?.interests ?? []);
  const theme = resolveTravelerTheme(likes);
  const scenery = travelerThemes[theme];
  const selected = kind === "bucketlist" ? bucket : portfolio;
  const allPlaces = [
    ...new Map(
      [bucket, portfolio]
        .filter((query) => !query.isError)
        .flatMap((query) => query.data?.data ?? [])
        .map((item) => [item.place_id, item]),
    ).values(),
  ];
  const featured = allPlaces.find(
    (entry) =>
      entry.place && entry.place_id === profile?.data.featured_place_id,
  );
  const rows = selected.isError
    ? []
    : (selected.data?.data.filter(({ place }) => place) ?? []);
  const columns =
    kind === "portfolio" && width >= 360 && fontScale < 1.4 ? 2 : 1;
  const groups = Array.from(
    { length: Math.ceil(rows.length / columns) },
    (_, index) => rows.slice(index * columns, (index + 1) * columns),
  );
  const count = (query: typeof bucket) =>
    query.isSuccess && !query.isError ? String(query.data.data.length) : "—";
  return (
    <FlatList
      data={premium ? groups : []}
      keyExtractor={(items) => kind + items[0].place_id}
      refreshing={selected.isRefetching}
      onRefresh={() => {
        void selected.refetch();
        void traveler.refetch();
      }}
      contentContainerStyle={{
        paddingHorizontal: spacing.page + (width - pageWidth) / 2,
        paddingTop: insets.top + spacing.sm,
        paddingBottom: spacing.xl,
      }}
      renderItem={({ item: items }) => (
        <View style={{ flexDirection: "row", gap: spacing.md }}>
          {items.map((item) => (
            <View key={item.place_id} style={{ flex: 1 }}>
              <ProfileCollection item={item} grid={columns === 2} />
            </View>
          ))}
          {columns === 2 && items.length === 1 && <View style={{ flex: 1 }} />}
        </View>
      )}
      ListHeaderComponent={
        <View style={{ gap: spacing.md, paddingBottom: spacing.page }}>
          <BrandHeader
            actions={
              <RoundAction
                icon="settings"
                label="Profile settings"
                onPress={() => router.push("/profile-settings")}
              />
            }
          />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.page,
            }}
          >
            <ProfileAvatar size={fontScale >= 1.4 ? 68 : 88} />
            <View style={{ flex: 1, gap: spacing.sm }}>
              <EditorialTitle size="title" accessibilityRole="header">
                {profile?.data.display_name}
              </EditorialTitle>
              <TravelerIdentityBadge interests={likes} />
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: spacing.sm,
                  alignItems: "center",
                }}
              >
                <View
                  style={{
                    paddingHorizontal: spacing.sm,
                    paddingVertical: spacing.xs,
                    borderRadius: radius.pill,
                    backgroundColor: premium ? brand.goldWash : colors.raised,
                  }}
                >
                  <Text
                    style={{
                      ...typography.caption,
                      fontWeight: "700",
                      color: premium ? brand.goldInk : colors.accent,
                    }}
                  >
                    {premium ? "Explorer+" : "Explorer"}
                  </Text>
                </View>
                <Action
                  label="Edit profile"
                  variant="quiet"
                  trailingIcon="edit"
                  style={{ paddingHorizontal: 0 }}
                  onPress={() => router.push("/account-settings")}
                />
              </View>
            </View>
          </View>
          {!!likes.length && (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: spacing.sm,
              }}
            >
              {likes.map((key) => (
                <View
                  key={key}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing.xs,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 6,
                    backgroundColor: colors.raised,
                    borderRadius: radius.pill,
                  }}
                >
                  <Icon
                    name={travelerMotifIcons[key]}
                    size={14}
                    color={colors.accent}
                  />
                  <Text style={{ ...typography.caption, color: colors.text }}>
                    {interestLabels[key]}
                  </Text>
                </View>
              ))}
            </View>
          )}
          {traveler.isError && (
            <Action
              label="Retry traveler identity"
              variant="quiet"
              onPress={() => void traveler.refetch()}
            />
          )}
          <View
            style={{
              flexDirection: "row",
              backgroundColor: colors.raised,
              borderRadius: radius.card,
              paddingVertical: spacing.md,
              overflow: "hidden",
            }}
          >
            <TravelerScenery theme={theme} />
            {[
              {
                label: "Bucketlisted",
                value: count(bucket),
                icon: "saved" as const,
              },
              {
                label: "In Portfolio",
                value: count(portfolio),
                icon: "photos" as const,
              },
            ].map(({ label, value, icon }, index) => (
              <View
                key={label}
                style={{
                  flex: 1,
                  alignItems: "center",
                  gap: spacing.xs,
                  borderLeftWidth: index ? 1 : 0,
                  borderColor: colors.line,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing.sm,
                  }}
                >
                  <Icon name={icon} size={20} color={colors.accent} />
                  <EditorialTitle size="title">{value}</EditorialTitle>
                </View>
                <Text style={{ ...typography.caption, color: colors.text }}>
                  {label}
                </Text>
              </View>
            ))}
          </View>
          <View style={{ gap: spacing.sm }}>
            {featured ? (
              <>
                <ProfileCollection item={featured} featured />
                <Action
                  label="Change Featured Place"
                  variant="quiet"
                  style={{ alignSelf: "flex-start" }}
                  onPress={() => setChoosingFeature(!choosingFeature)}
                />
              </>
            ) : (
              <View
                style={{
                  backgroundColor: colors.raised,
                  borderRadius: radius.card,
                  minHeight: 170,
                  padding: spacing.page,
                  gap: spacing.md,
                  overflow: "hidden",
                }}
              >
                <TravelerScenery theme={theme} />
                <EditorialTitle size="section">Featured Place</EditorialTitle>
                <Text
                  style={{
                    ...typography.body,
                    color: colors.muted,
                    maxWidth: "80%",
                  }}
                >
                  {profile?.data.featured_place_id
                    ? "Your selected place is currently unavailable."
                    : "A place that feels like you."}
                </Text>
                <Action
                  label="Choose Featured Place"
                  variant="secondary"
                  style={{ alignSelf: "flex-start" }}
                  trailingIcon="star"
                  onPress={() => setChoosingFeature(!choosingFeature)}
                />
              </View>
            )}
            {choosingFeature && (
              <View style={{ gap: spacing.sm }}>
                {allPlaces
                  .filter(({ place }) => place)
                  .map((item) => (
                    <Action
                      key={item.place_id}
                      label={`Feature ${item.place!.title}`}
                      variant="secondary"
                      align="leading"
                      busy={update.busy}
                      onPress={async () => {
                        if (
                          await update.save({
                            featured_place_id: item.place_id,
                          })
                        )
                          setChoosingFeature(false);
                      }}
                    />
                  ))}
                {!allPlaces.length && (
                  <>
                    <Text style={{ ...typography.body, color: colors.muted }}>
                      Save a destination to choose it as your Featured Place.
                    </Text>
                    <Action
                      label="Explore places"
                      onPress={() => router.navigate("/")}
                    />
                  </>
                )}
                {!!profile?.data.featured_place_id && (
                  <Action
                    label="Remove Featured Place"
                    variant="quiet"
                    busy={update.busy}
                    onPress={() =>
                      void update.save({ featured_place_id: null })
                    }
                  />
                )}
              </View>
            )}
            {!!update.error && (
              <Text
                accessibilityRole="alert"
                style={{ ...typography.body, color: colors.danger }}
              >
                {update.error}
              </Text>
            )}
          </View>
          <View
            accessibilityRole="tablist"
            style={{
              flexDirection: stackCollectionTabs ? "column" : "row",
              padding: spacing.xs,
              gap: spacing.xs,
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.line,
              borderRadius: radius.pill,
            }}
          >
            {(["bucketlist", "portfolio"] as const).map((option) => {
              const selected = kind === option;
              const label =
                option === "bucketlist" ? "Bucketlist" : "Portfolio";
              const surface = selected ? colors.raised : colors.surface;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="tab"
                  accessibilityLabel={label}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setKind(option);
                    setChoosingFeature(false);
                  }}
                  style={({ pressed }) => ({
                    flex: stackCollectionTabs ? undefined : 1,
                    minHeight: 48,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: spacing.xs,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: surface,
                    borderWidth: 1,
                    borderColor: selected ? colors.accent : colors.line,
                    borderRadius: radius.pill,
                    overflow: "hidden",
                    opacity: pressed ? 0.75 : 1,
                  })}
                >
                  <TravelerScenery
                    theme={theme}
                    variant="collection-tab"
                    surface={surface}
                  />
                  <Text
                    style={{
                      ...typography.label,
                      color: colors.text,
                      fontWeight: selected
                        ? "700"
                        : typography.label.fontWeight,
                      textAlign: "center",
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View
            style={{
              minHeight: 68,
              justifyContent: "center",
              overflow: "hidden",
              backgroundColor: colors.raised,
              borderRadius: radius.card,
              paddingHorizontal: spacing.md,
            }}
          >
            <TravelerScenery theme={theme} />
            <EditorialTitle size="section">
              {kind === "bucketlist" ? scenery.name : "Places you’ve been"}
            </EditorialTitle>
          </View>
        </View>
      }
      ListEmptyComponent={
        !premium ? (
          <StatusPanel
            inset={false}
            title="Explorer+ collections"
            message="Your account needs Explorer+ to save destinations."
          />
        ) : selected.isPending ? (
          <StatusPanel
            inset={false}
            title="Loading your places"
            loading={!selected.isPaused}
          />
        ) : selected.isError ? (
          <StatusPanel
            inset={false}
            title="Your places couldn’t load"
            onRetry={() => void selected.refetch()}
          />
        ) : (
          <View
            style={{
              minHeight: 200,
              backgroundColor: colors.raised,
              borderRadius: radius.card,
              padding: spacing.page,
              gap: spacing.md,
              overflow: "hidden",
            }}
          >
            <TravelerScenery theme={theme} />
            <EditorialTitle size="section" style={{ maxWidth: "80%" }}>
              {kind === "portfolio"
                ? "Your adventures will live here."
                : scenery.empty}
            </EditorialTitle>
            <Text
              style={{
                ...typography.body,
                color: colors.muted,
                maxWidth: "80%",
              }}
            >
              {kind === "portfolio"
                ? "Add a place to Portfolio after you visit."
                : "Save a few places to start your next adventure."}
            </Text>
            <Action
              label="Explore places"
              variant="secondary"
              trailingIcon="arrow"
              style={{ alignSelf: "flex-start" }}
              onPress={() => router.navigate("/")}
            />
          </View>
        )
      }
    />
  );
}
