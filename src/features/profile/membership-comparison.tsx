import { StyleSheet, Text, View } from "react-native";
import { ExplorerPlusBadge } from "@/components/explorer-plus-badge";
import { Icon } from "@/components/icon";
import { radius, spacing, useAppTheme } from "@/theme";

const features = [
  ["Free access", true, true, false],
  ["Browse destinations", true, true, true],
  ["Profile and free guides", false, true, true],
  ["Rate and review destinations", false, true, true],
  ["Unlimited destinations", false, false, true],
  ["Bucketlist and Portfolio", false, false, true],
  ["Itinerary planner", false, false, true],
  ["In-app navigation", false, false, true, true],
  ["Travel leaderboard", false, false, true, true],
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
      <View
        style={[
          styles.row,
          styles.header,
          divider,
          { backgroundColor: colors.raised },
        ]}
      >
        <Text
          style={{ ...typography.labelStrong, color: colors.text, flex: 1.5 }}
        >
          Feature
        </Text>
        {plans.map((plan) => (
          <View key={plan} style={styles.plan}>
            {plan === "Guest" ? (
              <Text style={{ ...typography.captionStrong, color: colors.text }}>
                Guest
              </Text>
            ) : (
              <ExplorerPlusBadge free={plan === "Explorer"} compact />
            )}
          </View>
        ))}
      </View>
      {features.map(
        (
          [label, publicAccess, memberAccess, plusAccess, comingSoon],
          index,
        ) => (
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
              ? [publicAccess, memberAccess, plusAccess]
              : [memberAccess, plusAccess]
            ).map((included, column) => (
              <View
                key={plans[column]}
                accessible
                accessibilityLabel={`${plans[column]}: ${included ? (comingSoon ? "coming soon" : "included") : "unavailable"}`}
                style={{ flex: 1, alignItems: "center" }}
              >
                {included && comingSoon ? (
                  <Text
                    style={{
                      ...typography.caption,
                      color: colors.muted,
                      textAlign: "center",
                    }}
                  >
                    Coming soon
                  </Text>
                ) : (
                  <Icon
                    name={included ? "check" : "subtract"}
                    size={16}
                    color={included ? colors.accent : colors.muted}
                  />
                )}
              </View>
            ))}
          </View>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    gap: spacing.xs,
  },
  header: { paddingVertical: spacing.sm },
  plan: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
