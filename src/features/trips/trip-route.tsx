import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { EditorialTitle } from "@/components/editorial-title";
import { Action } from "@/components/action";
import { Icon } from "@/components/icon";
import type { TripStop } from "@/lib/api/trips";
import { radius, spacing, useAppTheme } from "@/theme";
import { RouteMap } from "./route-map";
import { shorterRouteOrder } from "./stop-order";

export function TripRoute({
  stops,
  onOptimize,
}: {
  stops: TripStop[];
  onOptimize?: (ids: string[]) => void;
}) {
  const { colors, typography } = useAppTheme();
  const shorterOrder = onOptimize ? shorterRouteOrder(stops) : undefined;
  const points = stops.flatMap((stop, index) =>
    stop.place?.coordinates
      ? [{ number: index + 1, coordinates: stop.place.coordinates }]
      : [],
  );
  return (
    <View
      style={{
        borderRadius: radius.card,
        backgroundColor: colors.surface,
        overflow: "hidden",
      }}
    >
      <View style={{ padding: spacing.md, gap: spacing.xs }}>
        <EditorialTitle accessibilityRole="header" size="card">
          Route stops
        </EditorialTitle>
        {stops.length > 0 && (
          <ScrollView nestedScrollEnabled style={{ maxHeight: 160 }}>
            {stops.map((stop, index) => {
              const id = stop.place?.id;
              const name = stop.place?.title ?? "Destination unavailable";
              return (
                <Pressable
                  key={stop.id}
                  accessibilityRole={id ? "button" : undefined}
                  disabled={!id}
                  onPress={() =>
                    id &&
                    router.push({
                      pathname: "/place/[id]",
                      params: { id, planner: "1" },
                    })
                  }
                  style={{
                    minHeight: 44,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing.sm,
                  }}
                >
                  <Text
                    style={{
                      ...typography.label,
                      color: colors.accent,
                      minWidth: 24,
                    }}
                  >
                    {index + 1}
                  </Text>
                  <Text
                    style={{ ...typography.body, color: colors.text, flex: 1 }}
                  >
                    {name}
                  </Text>
                  {id && <Icon name="chevron" size={14} color={colors.muted} />}
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        <Text style={{ ...typography.caption, color: colors.muted }}>
          {points.length > 1
            ? "The line shows your stop order."
            : points.length === 1
              ? "One stop has a map location."
              : "No map locations for this day yet."}
        </Text>
        {shorterOrder && onOptimize && (
          <Action
            label="Optimize route"
            variant="quiet"
            trailingIcon="navigation"
            onPress={() => onOptimize(shorterOrder)}
            style={{ alignSelf: "flex-start" }}
          />
        )}
      </View>
      {points.length > 0 && <RouteMap points={points} />}
    </View>
  );
}
