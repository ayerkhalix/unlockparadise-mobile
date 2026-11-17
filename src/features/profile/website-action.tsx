import { useState } from "react";
import { Linking, Text, View } from "react-native";
import { Action } from "@/components/action";
import { config } from "@/lib/api/config";
import { spacing, typography, useAppTheme } from "@/theme";

type Destination =
  | "/about/"
  | "/contact/"
  | "/privacy-policy/"
  | "/terms/"
  | "/refunds/"
  | "/merch/"
  | "/merch/cart/"
  | "account-deletion-help"
  | "membership-help";

const support = "support@unlockparadise.ph";

export function WebsiteAction({
  label,
  destination,
}: {
  label: string;
  destination: Destination;
}) {
  const { colors } = useAppTheme();
  const [error, setError] = useState(false);
  const subject =
    destination === "account-deletion-help"
      ? "Account deletion request"
      : "Explorer+ membership support";
  const href = destination.startsWith("/")
    ? new URL(destination, config.apiBaseUrl).href
    : `mailto:${support}?subject=${encodeURIComponent(subject)}`;
  return (
    <View style={{ gap: spacing.xs }}>
      <Action
        label={label}
        variant="secondary"
        align="leading"
        trailingIcon="chevron"
        onPress={() => {
          setError(false);
          void Linking.openURL(href).catch(() => setError(true));
        }}
      />
      {error && (
        <Text
          accessibilityRole="alert"
          selectable
          style={{ ...typography.body, color: colors.danger }}
        >
          {destination.startsWith("/")
            ? "The website couldn’t open. Please try again."
            : `Email couldn’t open. You can reach support at ${support}.`}
        </Text>
      )}
    </View>
  );
}
