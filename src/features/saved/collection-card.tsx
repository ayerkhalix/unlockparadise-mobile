import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { EditorialTitle } from "@/components/editorial-title";
import { RoundAction } from "@/components/round-action";
import { TripPhoto } from "@/features/trips/trip-photo";
import type { CollectionEntry } from "@/lib/api/collections";
import { radius, spacing, typography, useAppTheme } from "@/theme";

export function CollectionCard({
  item,
  onRemove,
  removeLabel,
  onFeature,
  featured,
  busy,
  compact,
}: {
  item: CollectionEntry;
  onRemove?: () => void;
  removeLabel?: string;
  onFeature?: () => void;
  featured?: boolean;
  busy?: boolean;
  compact?: boolean;
}) {
  const { colors } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const inline =
    !compact && !!(onRemove || onFeature) && width >= 390 && fontScale < 1.35;
  const place = item.place;
  const title = place?.title || "Destination unavailable";
  return (
    <View
      style={{
        borderRadius: radius.card,
        borderCurve: "continuous",
        backgroundColor: colors.surface,
        width: compact ? 222 : undefined,
        flexDirection: inline ? "row" : "column",
        alignItems: inline ? "center" : undefined,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !place }}
        disabled={!place}
        onPress={() =>
          router.push({
            pathname: "/place/[id]",
            params: { id: item.place_id },
          })
        }
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
          minHeight: 72,
          flex: inline ? 1 : undefined,
          padding: spacing.md,
          opacity: pressed ? 0.75 : 1,
        })}
      >
        {!!place?.image && (
          <View
            style={{
              width: 60,
              borderRadius: radius.control,
              overflow: "hidden",
            }}
          >
            <TripPhoto source={place.image} size={60} label={title} />
          </View>
        )}
        <View style={{ flex: 1, gap: spacing.xs }}>
          <EditorialTitle size="card">{title}</EditorialTitle>
          {!!(place?.area || place?.category) && (
            <Text style={{ ...typography.caption, color: colors.muted }}>
              {[place.area, place.category].filter(Boolean).join(" · ")}
            </Text>
          )}
        </View>
      </Pressable>
      {(onRemove || onFeature) && (
        <View
          style={{
            flexDirection: "row",
            flexWrap: inline ? "nowrap" : "wrap",
            paddingHorizontal: spacing.sm,
            justifyContent: "flex-end",
            gap: spacing.xs,
          }}
        >
          {onFeature && (
            <RoundAction
              icon={featured ? "starFilled" : "star"}
              label={
                featured
                  ? `Remove ${title} from profile`
                  : `Feature ${title} on profile`
              }
              onPress={onFeature}
              busy={busy}
              color={featured ? colors.gold : colors.muted}
            />
          )}
          {onRemove && (
            <RoundAction
              icon="close"
              label={removeLabel ?? `Remove ${title}`}
              onPress={onRemove}
              busy={busy}
              color={colors.muted}
            />
          )}
        </View>
      )}
    </View>
  );
}
