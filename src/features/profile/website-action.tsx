import { useState } from "react";
import { Linking, Platform, Text, View } from "react-native";
import { Action } from "@/components/action";
import { config } from "@/lib/api/config";
import { palette, spacing, useAppTheme } from "@/theme";
import {
  isWebsiteDocument,
  WebsiteDocumentModal,
  type WebsiteDocumentPath,
} from "./website-document";

type Destination =
  | WebsiteDocumentPath
  | "/checkout/"
  | `/checkout/?plan=${string}`
  | "/join/"
  | "/merch/"
  | "/merch/cart/"
  | `/merch/products/${string}/`
  | "account-deletion-help"
  | "membership-help";

const support = "support@unlockparadise.ph";

export function WebsiteAction({
  label,
  destination,
  variant = "secondary",
  tone,
}: {
  label: string;
  destination: Destination;
  variant?: "primary" | "secondary";
  tone?: "photo";
}) {
  const { colors, typography } = useAppTheme();
  const [error, setError] = useState(false);
  const [opening, setOpening] = useState(false);
  const [document, setDocument] = useState<WebsiteDocumentPath>();
  const checkout = destination.startsWith("/checkout/");
  if (checkout && Platform.OS !== "web") return null;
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
        variant={variant}
        tone={tone}
        busy={opening}
        align={variant === "primary" ? "center" : "leading"}
        trailingIcon={checkout ? "external" : "chevron"}
        onPress={async () => {
          if (isWebsiteDocument(destination)) {
            setDocument(destination);
            return;
          }
          setError(false);
          setOpening(true);
          try {
            await Linking.openURL(href);
          } catch {
            setError(true);
          } finally {
            setOpening(false);
          }
        }}
      />
      {document && (
        <WebsiteDocumentModal
          path={document}
          onClose={() => setDocument(undefined)}
        />
      )}
      {error && (
        <Text
          accessibilityRole="alert"
          selectable
          style={{
            ...typography.body,
            color: tone === "photo" ? palette.dark.danger : colors.danger,
          }}
        >
          {destination.startsWith("/")
            ? "The website couldn’t open. Please try again."
            : `Email couldn’t open. You can reach support at ${support}.`}
        </Text>
      )}
    </View>
  );
}
