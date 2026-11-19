import { Alert, Text, View } from "react-native";
import { useState } from "react";
import { Action } from "@/components/action";
import type { CollectionOperation } from "@/lib/api/collections";
import { spacing, typography, useAppTheme } from "@/theme";
import { useCollection, useCollectionAction } from "./collection-queries";

export function DestinationCollectionActions({
  id,
  verifiedGuide,
  compact = false,
}: {
  id: string;
  verifiedGuide: boolean;
  compact?: boolean;
}) {
  const { colors } = useAppTheme();
  const bucket = useCollection("bucketlist");
  const portfolio = useCollection("portfolio", verifiedGuide);
  const action = useCollectionAction();
  const [undo, setUndo] = useState<CollectionOperation[]>();
  const [notice, setNotice] = useState("");
  const saved = !!bucket.data?.data.some((entry) => entry.place_id === id);
  const visited = !!portfolio.data?.data.some((entry) => entry.place_id === id);
  const saving = action.busy === id;
  async function update(
    op: CollectionOperation,
    message: string,
    reverse?: CollectionOperation[],
  ) {
    setNotice("");
    setUndo(undefined);
    if (await action.change(id, [op])) {
      setNotice(message);
      setUndo(reverse);
    }
  }
  if (bucket.isError || (verifiedGuide && portfolio.isError))
    return (
      <Action
        label="Retry saved status"
        variant="quiet"
        onPress={() => {
          void bucket.refetch();
          if (verifiedGuide) void portfolio.refetch();
        }}
      />
    );
  if (!bucket.data || (verifiedGuide && !portfolio.data)) return null;
  return (
    <View style={{ gap: spacing.sm, flex: compact ? 1 : undefined }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        <Action
          label={saved ? "Remove from Bucketlist" : "Add to Bucketlist"}
          displayLabel={compact ? (saved ? "Saved" : "Save") : undefined}
          style={
            compact ? { flex: 1, paddingHorizontal: spacing.sm } : undefined
          }
          variant="secondary"
          trailingIcon={compact ? undefined : saved ? "savedFilled" : "saved"}
          busy={saving}
          onPress={() =>
            void (saved
              ? update("unsave", "Removed from Bucketlist.", ["save"])
              : update("save", "Added to Bucketlist."))
          }
        />
        {verifiedGuide && (
          <Action
            label={visited ? "Remove from Portfolio" : "Add to Portfolio"}
            displayLabel={
              compact ? (visited ? "Visited" : "Portfolio") : undefined
            }
            style={compact ? { paddingHorizontal: spacing.sm } : undefined}
            variant="secondary"
            disabled={saving}
            onPress={() => {
              if (visited)
                void update(
                  "unvisit",
                  "Removed from Portfolio.",
                  saved ? ["visit", "save"] : ["visit"],
                );
              else if (saved)
                Alert.alert(
                  "Add to Portfolio?",
                  "This moves the destination out of your Bucketlist.",
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Add to Portfolio",
                      onPress: () =>
                        void update("visit", "Moved to Portfolio.", [
                          "unvisit",
                          "save",
                        ]),
                    },
                  ],
                );
              else void update("visit", "Added to Portfolio.");
            }}
          />
        )}
      </View>
      {!!(action.error || notice) && (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            gap: spacing.sm,
          }}
        >
          <Text
            accessibilityLiveRegion="polite"
            style={{
              ...typography.caption,
              color: action.error ? colors.danger : colors.muted,
            }}
          >
            {action.error || notice}
          </Text>
          {undo && (
            <Action
              label="Undo"
              variant="quiet"
              busy={saving}
              onPress={async () => {
                if (await action.change(id, undo)) {
                  setUndo(undefined);
                  setNotice("Change undone.");
                }
              }}
            />
          )}
        </View>
      )}
    </View>
  );
}
