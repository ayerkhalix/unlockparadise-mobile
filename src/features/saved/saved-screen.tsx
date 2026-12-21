import { useCallback, useEffect, useState } from "react";
import { BackHandler, Platform, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Animated from "react-native-reanimated";
import { useTabHeader } from "@/components/tab-header";
import { Action } from "@/components/action";
import { FeatureHelp, portfolioVisitPrompt } from "@/components/feature-help";
import { RoundAction } from "@/components/round-action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { StatusPanel } from "@/components/status-panel";
import {
  undoRemoval,
  type Collection,
  type CollectionEntry,
} from "@/lib/api/collections";
import { useAccount } from "@/lib/query/provider";
import { radius, spacing, useAppTheme } from "@/theme";
import { CollectionCard } from "./collection-card";
import { TravelerScenery } from "@/features/profile/traveler-scenery";
import { ExplorerPlusPreview } from "@/features/profile/explorer-plus-preview";
import { useTraveler } from "@/features/profile/profile-queries";
import { resolveTravelerTheme } from "@/lib/traveler-theme";
import { useCollection, useCollectionAction } from "./collection-queries";

const labels = { bucketlist: "Bucketlist", portfolio: "Portfolio" };

function BucketlistHeading({ children }: React.PropsWithChildren) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        paddingHorizontal: spacing.page,
        paddingTop: spacing.sm,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing.sm,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          flexShrink: 1,
        }}
      >
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <Icon name="bucket" size={25} color={colors.accent} />
        </View>
        <EditorialTitle
          size="title"
          accessibilityRole="header"
          style={{ flexShrink: 1 }}
        >
          Bucketlist
        </EditorialTitle>
      </View>
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}
      >
        {children}
        <FeatureHelp feature="Bucketlist" />
      </View>
    </View>
  );
}

function CollectionList({ kind }: { kind: Collection }) {
  const { colors, typography } = useAppTheme();
  const { headerInset, onScroll, resetHeader } = useTabHeader();
  const query = useCollection(kind);
  const { busy, error, change, changeMany } = useCollectionAction();
  const [undo, setUndo] = useState<CollectionEntry[]>([]);
  const [selection, setSelection] = useState<Set<string>>();
  const [refreshing, setRefreshing] = useState(false);
  const traveler = useTraveler();
  const scenery = resolveTravelerTheme(
    traveler.isError ? undefined : traveler.data?.interests,
  );
  const rows = query.data?.data ?? [];
  const bucketlist = kind === "bucketlist";
  const selecting = selection !== undefined;
  const selectedRows = selection
    ? rows.filter((row) => selection.has(row.place_id))
    : [];
  const selectedCount = selectedRows.length;
  const allSelected = rows.length > 0 && selectedCount === rows.length;
  useEffect(() => {
    if (!undo.length) return;
    const timer = setTimeout(() => setUndo([]), 5000);
    return () => clearTimeout(timer);
  }, [undo]);
  const heading = bucketlist && !selecting && (
    <BucketlistHeading>
      {rows.length > 0 && (
        <Action
          label="Select"
          compact
          variant="quiet"
          disabled={!!busy}
          onPress={() => {
            resetHeader?.();
            setSelection(new Set());
          }}
        />
      )}
    </BucketlistHeading>
  );

  useFocusEffect(
    useCallback(() => {
      if (!selecting) return;
      const back = BackHandler.addEventListener("hardwareBackPress", () => {
        if (!busy) setSelection(undefined);
        return true;
      });
      return () => back.remove();
    }, [busy, selecting]),
  );

  function toggle(id: string) {
    if (busy) return;
    if (!selecting) resetHeader?.();
    setSelection((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function removeSelected() {
    const removed = await changeMany(
      selectedRows.map(({ place_id: id }) => ({ id, operations: ["unsave"] })),
    );
    if (!removed.size) return;
    setUndo(selectedRows.filter((row) => removed.has(row.place_id)));
    const remaining = selectedRows.filter((row) => !removed.has(row.place_id));
    setSelection(
      remaining.length
        ? new Set(remaining.map((row) => row.place_id))
        : undefined,
    );
  }

  if (query.isPending)
    return (
      <View
        style={{
          paddingTop: headerInset + (bucketlist ? 0 : spacing.page),
          alignSelf: "center",
          width: "100%",
          maxWidth: bucketlist ? 600 : undefined,
        }}
      >
        {heading}
        <View
          style={{
            paddingHorizontal: spacing.page,
            paddingTop: bucketlist ? spacing.sm : 0,
          }}
        >
          <StatusPanel
            title={
              query.isPaused
                ? "Connect to load your saved places"
                : "Loading " + labels[kind]
            }
            inset={false}
            loading={!query.isPaused}
            skeleton={bucketlist ? "collection-cover" : "collection"}
          />
        </View>
      </View>
    );
  if (query.isError && !query.data)
    return (
      <View style={{ paddingTop: headerInset }}>
        {heading}
        <StatusPanel
          title={`Couldn’t load your ${labels[kind]}`}
          onRetry={() => void query.refetch()}
        />
      </View>
    );
  const notice =
    error || (query.isRefetchError ? `Couldn’t refresh ${labels[kind]}.` : "");
  const listHeader = (
    <>
      {heading}
      {!!notice && (
        <Text
          accessibilityRole="alert"
          style={{
            ...typography.body,
            color: colors.danger,
            paddingHorizontal: spacing.page,
          }}
        >
          {notice}
        </Text>
      )}
      {undo.length > 0 && (
        <View
          style={{
            paddingHorizontal: spacing.page,
            marginTop: spacing.sm,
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
            {undo.length === 1
              ? `Removed from ${labels[kind]}.`
              : `${undo.length} destinations removed.`}
          </Text>
          <Action
            label="Undo"
            variant="quiet"
            busy={!!busy}
            onPress={async () => {
              const restored = await changeMany(
                undo.map((row) => ({
                  id: row.place_id,
                  operations: undoRemoval(kind, row),
                })),
              );
              setUndo((rows) =>
                rows.filter((row) => !restored.has(row.place_id)),
              );
            }}
          />
        </View>
      )}
    </>
  );
  return (
    <View
      style={
        bucketlist
          ? { flex: 1, alignSelf: "center", width: "100%", maxWidth: 600 }
          : { flex: 1 }
      }
    >
      {selecting && (
        <View
          style={{
            paddingTop: headerInset + spacing.sm,
            paddingHorizontal: spacing.page,
            paddingBottom: spacing.sm,
            backgroundColor: colors.background,
          }}
        >
          <View
            style={{
              borderRadius: radius.card,
              backgroundColor: colors.raised,
              paddingStart: spacing.md,
              paddingEnd: spacing.xs,
              flexDirection: "row",
              alignItems: "center",
              flexWrap: "wrap",
              gap: spacing.xs,
            }}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={{ ...typography.label, flexGrow: 1, color: colors.text }}
            >
              {selectedCount} selected
            </Text>
            <Action
              label={allSelected ? "Deselect all" : "Select all"}
              compact
              variant="quiet"
              disabled={!!busy || !rows.length}
              onPress={() =>
                setSelection(
                  new Set(
                    allSelected ? [] : rows.map(({ place_id }) => place_id),
                  ),
                )
              }
            />
            <RoundAction
              label={`Remove ${selectedCount} ${selectedCount === 1 ? "destination" : "destinations"}`}
              icon="trash"
              color={colors.danger}
              busy={!!busy}
              disabled={!selectedCount}
              onPress={() => void removeSelected()}
            />
            <Action
              label={selectedCount ? "Cancel" : "Done"}
              compact
              variant="quiet"
              disabled={!!busy}
              onPress={() => setSelection(undefined)}
            />
          </View>
        </View>
      )}
      <Animated.FlatList
        ListHeaderComponent={listHeader}
        ListHeaderComponentStyle={
          bucketlist
            ? { marginHorizontal: -spacing.page, paddingBottom: spacing.sm }
            : undefined
        }
        onScroll={selecting ? undefined : onScroll}
        scrollEventThrottle={16}
        data={rows}
        style={{ flex: 1 }}
        keyExtractor={(item) => item.place_id}
        contentContainerStyle={{
          paddingHorizontal: spacing.page,
          paddingBottom: spacing.page,
          paddingTop: selecting
            ? 0
            : headerInset + (bucketlist ? 0 : spacing.page),
          gap: bucketlist ? spacing.md : spacing.xs,
        }}
        refreshing={refreshing}
        onRefresh={async () => {
          setRefreshing(true);
          try {
            await query.refetch();
          } finally {
            setRefreshing(false);
          }
        }}
        renderItem={({ item }) => (
          <CollectionCard
            item={item}
            cover={bucketlist}
            checked={selection?.has(item.place_id)}
            onSelect={bucketlist ? () => toggle(item.place_id) : undefined}
            removeLabel={
              item.place?.title
                ? `Remove ${item.place.title} from ${labels[kind]}`
                : undefined
            }
            busy={!!busy}
            onRemove={
              bucketlist
                ? undefined
                : async () => {
                    if (await change(item.place_id, ["unvisit"]))
                      setUndo([item]);
                  }
            }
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
            {kind === "portfolio" ? (
              <Text style={{ ...typography.body, color: colors.text }}>
                {portfolioVisitPrompt}
              </Text>
            ) : (
              <>
                <StatusPanel inset={false} title="Your Bucketlist is empty" />
                <Action
                  label="Find destinations"
                  variant="secondary"
                  onPress={() => router.navigate("/destinations")}
                />
              </>
            )}
          </View>
        }
      />
    </View>
  );
}

export function SavedScreen({ kind = "bucketlist" }: { kind?: Collection }) {
  const { verifiedOwner, identity, premium, restoring, checking } =
    useAccount();
  const access = !!verifiedOwner && premium;
  const { headerInset, onScroll } = useTabHeader();
  return (
    <View style={{ flex: 1 }}>
      {access ? (
        <CollectionList key={verifiedOwner + kind} kind={kind} />
      ) : (
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{
            padding: spacing.page,
            paddingTop: headerInset + spacing.sm,
            gap: spacing.sm,
          }}
        >
          {kind === "bucketlist" && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <EditorialTitle size="title" accessibilityRole="header">
                Bucketlist
              </EditorialTitle>
              <FeatureHelp feature="Bucketlist" />
            </View>
          )}
          {restoring || (identity && !verifiedOwner && checking) ? (
            <StatusPanel
              inset={false}
              title="Loading saved places"
              loading
              skeleton="collection"
            />
          ) : identity && !verifiedOwner ? (
            <>
              <StatusPanel inset={false} title="Check your account" />
              <Action
                label="Open Profile"
                variant="secondary"
                onPress={() => router.navigate("/profile")}
              />
            </>
          ) : (
            <ExplorerPlusPreview
              feature={kind}
              guest={!identity && Platform.OS !== "web"}
            />
          )}
        </Animated.ScrollView>
      )}
    </View>
  );
}
