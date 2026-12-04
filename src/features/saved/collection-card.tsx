import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { RoundAction } from "@/components/round-action";
import { isTripPhotoSource, TripPhoto } from "@/features/trips/trip-photo";
import type { CollectionEntry } from "@/lib/api/collections";
import { radius, spacing, useAppTheme } from "@/theme";

export function CollectionCard({
  item,
  onRemove,
  removeLabel,
  busy,
  onSelect,
  checked,
  cover = false,
}: {
  item: CollectionEntry;
  onRemove?: () => void;
  removeLabel?: string;
  busy?: boolean;
  onSelect?: () => void;
  checked?: boolean;
  cover?: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const inline = !cover && !!onRemove && width >= 390 && fontScale < 1.35;
  const place = item.place;
  const title = place?.title || "Destination unavailable";
  const selecting = checked !== undefined;
  const photoWidth = Math.min(width, 600) - 2 * spacing.page;
  const photoRatio = photoWidth / Math.min(240, photoWidth / 1.7);
  const image = place?.image;
  const frameFill = checked ? colors.raised : colors.surface;
  const frameEdge = checked ? colors.accent : colors.line;
  const subtitle = [place?.area, place?.category].filter(Boolean).join(" · ");
  const disabled = selecting ? busy : !place && !onSelect;
  return (
    <View
      style={{
        borderRadius: radius.card,
        borderCurve: "continuous",
        backgroundColor: frameFill,
        borderWidth: cover ? 1 : 0,
        borderColor: frameEdge,
        overflow: cover ? "hidden" : undefined,
        flexDirection: inline ? "row" : "column",
        alignItems: inline ? "center" : undefined,
      }}
    >
      <Pressable
        accessibilityRole={selecting ? "checkbox" : "button"}
        accessibilityLabel={title}
        accessibilityHint={
          onSelect && !selecting ? "Hold to select destinations." : undefined
        }
        accessibilityState={{ disabled, checked }}
        disabled={disabled}
        onLongPress={onSelect}
        onPress={() => {
          if (selecting || !place) onSelect?.();
          else
            router.push({
              pathname: "/place/[id]",
              params: { id: item.place_id },
            });
        }}
        style={({ pressed }) => ({
          flex: inline ? 1 : undefined,
          opacity: pressed ? 0.82 : 1,
        })}
      >
        {cover &&
          (isTripPhotoSource(image) ? (
            <TripPhoto
              source={image}
              size={photoWidth}
              aspectRatio={photoRatio}
              label={title}
              fallbackIcon="photos"
            />
          ) : (
            <View
              style={{
                aspectRatio: photoRatio,
                backgroundColor: colors.raised,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="photos" color={colors.muted} size={28} />
            </View>
          ))}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
            minHeight: 64,
            padding: spacing.md,
          }}
        >
          {!cover && isTripPhotoSource(image) && (
            <View
              style={{
                width: 60,
                borderRadius: radius.control,
                overflow: "hidden",
              }}
            >
              <TripPhoto source={image} size={60} label={title} />
            </View>
          )}
          <View style={{ flex: 1, gap: spacing.xs }}>
            <EditorialTitle size="card">{title}</EditorialTitle>
            {!!subtitle && (
              <Text style={{ ...typography.caption, color: colors.muted }}>
                {subtitle}
              </Text>
            )}
          </View>
          {onSelect && (
            <View
              style={{
                width: 27,
                height: 27,
                borderRadius: radius.pill,
                borderWidth: selecting ? 1 : 0,
                borderColor: checked ? colors.action : colors.muted,
                backgroundColor: checked
                  ? colors.action
                  : selecting
                    ? "transparent"
                    : colors.raised,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {checked ? (
                <Icon name="check" color={colors.onAction} size={13} />
              ) : !selecting ? (
                <Icon name="chevron" color={colors.accent} size={16} />
              ) : null}
            </View>
          )}
        </View>
      </Pressable>
      {onRemove && (
        <View
          style={{
            flexDirection: "row",
            paddingHorizontal: spacing.sm,
            justifyContent: "flex-end",
          }}
        >
          <RoundAction
            icon="close"
            label={removeLabel ?? `Remove ${title}`}
            onPress={onRemove}
            busy={busy}
            color={colors.muted}
          />
        </View>
      )}
    </View>
  );
}
