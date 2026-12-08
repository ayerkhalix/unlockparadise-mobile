import { Text, View } from "react-native";
import { useState, type ReactNode } from "react";
import { Action } from "@/components/action";
import { spacing, useAppTheme } from "@/theme";
import { useCollection, useCollectionAction } from "./collection-queries";

export function DestinationCollectionActions({
  id,
  compact = false,
  inline = false,
  children,
}: {
  id: string;
  compact?: boolean;
  inline?: boolean;
  children?: ReactNode;
}) {
  const { colors, typography } = useAppTheme();
  const bucket = useCollection("bucketlist");
  const action = useCollectionAction();
  const [undo, setUndo] = useState(false);
  const [notice, setNotice] = useState("");
  const saved = Boolean(
    bucket.data?.data.some((entry) => entry.place_id === id),
  );
  const busy = action.busy === id;
  return (
    <View style={{ gap: spacing.sm }}>
      <View
        style={{ flexDirection: inline ? "row" : "column", gap: spacing.sm }}
      >
        <Action
          label={saved ? "Remove from Bucketlist" : "Add to Bucketlist"}
          displayLabel={saved ? "" : compact ? "Bucketlist" : undefined}
          variant="secondary"
          trailingIcon={saved ? "bucketChecked" : "bucket"}
          iconPlacement={inline ? "top" : undefined}
          style={
            inline ? { flex: 1, paddingHorizontal: spacing.sm } : undefined
          }
          selected={saved}
          busy={busy}
          disabled={!bucket.data}
          onPress={async (event) => {
            setNotice("");
            setUndo(false);
            if (
              await action.change(
                id,
                [saved ? "unsave" : "save"],
                event.nativeEvent,
              )
            ) {
              setNotice(
                saved ? "Removed from Bucketlist." : "Added to Bucketlist.",
              );
              setUndo(saved);
            }
          }}
        />
        {children}
      </View>
      {bucket.isError && !bucket.data && (
        <Action
          label="Retry Bucketlist status"
          variant="quiet"
          onPress={() => void bucket.refetch()}
        />
      )}
      {!!(action.error || notice) && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            flexWrap: "wrap",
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
              busy={busy}
              onPress={async () => {
                if (await action.change(id, ["save"])) {
                  setUndo(false);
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
