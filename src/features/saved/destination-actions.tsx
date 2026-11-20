import { Alert, Text, View, useWindowDimensions } from "react-native";
import { useState } from "react";
import { Action } from "@/components/action";
import type { CollectionOperation } from "@/lib/api/collections";
import { spacing, useAppTheme } from "@/theme";
import { useCollection, useCollectionAction } from "./collection-queries";

export function DestinationCollectionActions({
  id,
  verifiedGuide,
  compact = false,
  inline = false,
}: {
  id: string;
  verifiedGuide: boolean;
  compact?: boolean;
  inline?: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const bucket = useCollection("bucketlist");
  const portfolio = useCollection("portfolio", verifiedGuide);
  const action = useCollectionAction();
  const [undo, setUndo] = useState<CollectionOperation[]>();
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState<"bucketlist" | "portfolio">();
  const saved = !!bucket.data?.data.some((entry) => entry.place_id === id);
  const visited = !!portfolio.data?.data.some((entry) => entry.place_id === id);
  const saving = action.busy === id;
  const failed = bucket.isError || (verifiedGuide && portfolio.isError);
  const ready =
    !failed && !!bucket.data && (!verifiedGuide || !!portfolio.data);
  const showIcons = !compact || (!inline && width >= 355 && fontScale < 1.3);
  const buttonStyle = compact
    ? { flex: 1, minWidth: 0, paddingHorizontal: spacing.sm }
    : undefined;
  async function update(
    collection: "bucketlist" | "portfolio",
    op: CollectionOperation,
    message: string,
    reverse?: CollectionOperation[],
  ) {
    setNotice("");
    setUndo(undefined);
    setPending(collection);
    if (await action.change(id, [op])) {
      setNotice(message);
      setUndo(reverse);
    }
    setPending(undefined);
  }
  return (
    <View style={{ gap: spacing.sm, flex: inline ? 2 : undefined }}>
      <View
        style={{
          flexDirection: "row",
          flexWrap: compact ? undefined : "wrap",
          gap: spacing.sm,
        }}
      >
        <Action
          label={saved ? "Remove from Bucketlist" : "Add to Bucketlist"}
          displayLabel={compact ? "Bucketlist" : undefined}
          style={buttonStyle}
          variant="secondary"
          trailingIcon={
            showIcons ? (saved ? "savedFilled" : "saved") : undefined
          }
          selected={saved}
          busy={saving && pending === "bucketlist"}
          disabled={!ready || saving}
          onPress={() =>
            void (saved
              ? update("bucketlist", "unsave", "Removed from Bucketlist.", [
                  "save",
                ])
              : update("bucketlist", "save", "Added to Bucketlist."))
          }
        />
        {verifiedGuide && (
          <Action
            label={visited ? "Remove from Portfolio" : "Add to Portfolio"}
            displayLabel={compact ? "Portfolio" : undefined}
            style={buttonStyle}
            variant="secondary"
            trailingIcon={
              showIcons && compact ? (visited ? "check" : "photos") : undefined
            }
            selected={visited}
            busy={saving && pending === "portfolio"}
            disabled={!ready || saving}
            onPress={() => {
              if (visited)
                void update(
                  "portfolio",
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
                        void update(
                          "portfolio",
                          "visit",
                          "Moved to Portfolio.",
                          ["unvisit", "save"],
                        ),
                    },
                  ],
                );
              else void update("portfolio", "visit", "Added to Portfolio.");
            }}
          />
        )}
      </View>
      {failed && (
        <Action
          label="Retry saved status"
          variant="quiet"
          onPress={() => {
            void bucket.refetch();
            if (verifiedGuide) void portfolio.refetch();
          }}
        />
      )}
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
