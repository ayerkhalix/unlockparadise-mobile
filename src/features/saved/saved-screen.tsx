import { useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { StatusPanel } from "@/components/status-panel";
import {
  undoRemoval,
  type Collection,
  type CollectionEntry,
} from "@/lib/api/collections";
import { useAccount } from "@/lib/query/provider";
import { spacing, useAppTheme } from "@/theme";
import { CollectionCard } from "./collection-card";
import { TravelerScenery } from "@/features/profile/traveler-scenery";
import {
  useTraveler,
  useProfileWrite,
} from "@/features/profile/profile-queries";
import { resolveTravelerTheme } from "@/lib/traveler-theme";
import { useCollection, useCollectionAction } from "./collection-queries";

const labels = { bucketlist: "Bucketlist", portfolio: "Portfolio" };

function CollectionList({ kind }: { kind: Collection }) {
  const { colors, typography } = useAppTheme();
  const { profile } = useAccount();
  const query = useCollection(kind);
  const { busy, error, change } = useCollectionAction();
  const feature = useProfileWrite();
  const [undo, setUndo] = useState<CollectionEntry>();
  const traveler = useTraveler();
  const scenery = resolveTravelerTheme(
    traveler.isError ? undefined : traveler.data?.interests,
  );
  const rows = query.isError ? [] : (query.data?.data ?? []);
  if (query.isPending)
    return (
      <StatusPanel
        title={
          query.isPaused
            ? "Connect to load your saved places"
            : "Loading " + labels[kind]
        }
        loading={!query.isPaused}
      />
    );
  if (query.isError)
    return (
      <StatusPanel
        title={`Couldn’t load your ${labels[kind]}`}
        onRetry={() => void query.refetch()}
      />
    );
  return (
    <>
      {(error || feature.error) && (
        <Text
          accessibilityRole="alert"
          style={{
            ...typography.body,
            color: colors.danger,
            paddingHorizontal: spacing.page,
          }}
        >
          {error || feature.error}
        </Text>
      )}
      {undo && (
        <View
          style={{
            paddingHorizontal: spacing.page,
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
            backgroundColor: colors.raised,
          }}
        >
          <Text
            accessibilityLiveRegion="polite"
            style={{ ...typography.body, flex: 1, color: colors.text }}
          >
            Removed from {labels[kind]}.
          </Text>
          <Action
            label="Undo"
            variant="quiet"
            busy={!!busy}
            onPress={async () => {
              if (await change(undo.place_id, undoRemoval(kind, undo)))
                setUndo(undefined);
            }}
          />
        </View>
      )}
      <FlatList
        data={rows}
        keyExtractor={(item) => item.place_id}
        contentContainerStyle={{ padding: spacing.page, gap: spacing.md }}
        refreshing={query.isRefetching}
        onRefresh={() => void query.refetch()}
        renderItem={({ item }) => (
          <CollectionCard
            item={item}
            busy={!!busy || feature.busy}
            featured={item.place_id === profile?.data.featured_place_id}
            onFeature={
              item.place
                ? () =>
                    void feature.save({
                      featured_place_id:
                        item.place_id === profile?.data.featured_place_id
                          ? null
                          : item.place_id,
                    })
                : undefined
            }
            onRemove={async () => {
              if (
                await change(item.place_id, [
                  kind === "bucketlist" ? "unsave" : "unvisit",
                ])
              )
                setUndo(item);
            }}
          />
        )}
        ListEmptyComponent={
          <View
            style={{
              gap: spacing.sm,
              minHeight: 230,
              backgroundColor: colors.raised,
              borderRadius: 16,
              padding: spacing.page,
              overflow: "hidden",
            }}
          >
            <TravelerScenery theme={scenery} />
            <StatusPanel
              inset={false}
              title={
                kind === "portfolio"
                  ? "Build up your portfolio"
                  : "Your Bucketlist is empty"
              }
            />
            <Action
              label="Find destinations"
              variant="secondary"
              onPress={() => router.navigate("/")}
            />
          </View>
        }
      />
    </>
  );
}

export function SavedScreen() {
  const { colors, typography } = useAppTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ collection?: string }>();
  const kind = params.collection === "portfolio" ? "portfolio" : "bucketlist";
  const { verifiedOwner, identity, premium, restoring, checking } =
    useAccount();
  const access = !!verifiedOwner && premium;
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          paddingHorizontal: spacing.page,
          paddingTop: insets.top + spacing.page,
          gap: spacing.md,
        }}
      >
        <EditorialTitle size="display" accessibilityRole="header">
          Saved places
        </EditorialTitle>
        <View
          accessibilityRole="tablist"
          style={{
            flexDirection: "row",
            borderBottomWidth: 1,
            borderColor: colors.line,
          }}
        >
          {(Object.keys(labels) as Collection[]).map((option) => (
            <Pressable
              key={option}
              accessibilityRole="tab"
              accessibilityState={{ selected: option === kind }}
              onPress={() => router.setParams({ collection: option })}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 48,
                padding: spacing.sm,
                justifyContent: "center",
                borderBottomWidth: 2,
                borderBottomColor:
                  option === kind ? colors.accent : "transparent",
                backgroundColor: pressed ? colors.raised : "transparent",
              })}
            >
              <Text
                style={{
                  ...typography.label,
                  textAlign: "center",
                  color: option === kind ? colors.accent : colors.muted,
                }}
              >
                {labels[option]}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {access ? (
        <CollectionList key={verifiedOwner + kind} kind={kind} />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.page, gap: spacing.sm }}
        >
          <StatusPanel
            inset={false}
            title={
              restoring || (identity && checking)
                ? "Checking account"
                : identity && !verifiedOwner
                  ? "Check your account"
                  : labels[kind] + " is an Explorer+ feature"
            }
            loading={restoring || (!!identity && checking && !verifiedOwner)}
            message={
              Platform.OS === "web"
                ? "Open the mobile app to use your saved collections."
                : undefined
            }
          />
          {!restoring &&
            Platform.OS !== "web" &&
            (!identity ? (
              <Action label="Sign in" onPress={() => router.push("/sign-in")} />
            ) : (
              <Action
                label={verifiedOwner ? "Membership details" : "Open Profile"}
                variant="secondary"
                onPress={() =>
                  verifiedOwner
                    ? router.push("/membership-details")
                    : router.navigate("/profile")
                }
              />
            ))}
        </ScrollView>
      )}
    </View>
  );
}
