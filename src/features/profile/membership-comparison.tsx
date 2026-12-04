import { StyleSheet, Text, View } from "react-native";
import { Icon } from "@/components/icon";
import { radius, spacing, useAppTheme } from "@/theme";

const features = [
  ["Browse destinations", true, true],
  ["Profile and free guides", false, true],
  ["Rate and review destinations", false, true],
  ["Premium destinations", false, false],
  ["Bucketlist and Portfolio", false, false],
  ["Itinerary planner", false, false],
] as const;

export function MembershipComparison({ guest = false }: { guest?: boolean }) {
  const { colors, typography } = useAppTheme();
  const plans = guest
    ? ["Guest", "Explorer", "Explorer+"]
    : ["Explorer", "Explorer+"];
  const divider = {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  };
  return (
    <View
      style={{
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.line,
        borderRadius: radius.card,
        backgroundColor: colors.surface,
        overflow: "hidden",
      }}
    >
      <View style={[styles.row, divider, { backgroundColor: colors.raised }]}>
        <Text
          style={{ ...typography.labelStrong, color: colors.text, flex: 1.5 }}
        >
          Feature
        </Text>
        {plans.map((plan) => (
          <Text
            key={plan}
            style={{
              ...typography.captionStrong,
              color: plan === "Explorer+" ? colors.gold : colors.text,
              textAlign: "center",
              flex: 1,
            }}
          >
            {plan}
          </Text>
        ))}
      </View>
      {features.map(([label, publicAccess, memberAccess], index) => (
        <View
          key={label}
          style={[styles.row, index < features.length - 1 && divider]}
        >
          <Text
            style={{ ...typography.caption, color: colors.text, flex: 1.5 }}
          >
            {label}
          </Text>
          {(guest
            ? [publicAccess, memberAccess, true]
            : [memberAccess, true]
          ).map((included, column) => (
            <View
              key={plans[column]}
              accessible
              accessibilityLabel={`${plans[column]}: ${included ? "included" : "unavailable"}`}
              style={{ flex: 1, alignItems: "center" }}
            >
              <Icon
                name={included ? "check" : "subtract"}
                size={16}
                color={included ? colors.accent : colors.muted}
              />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
});
