import { useState } from "react";
import { router } from "expo-router";
import { RoundAction } from "./round-action";
import { InfoDialog } from "./info-dialog";
import type { IconName } from "./icon";

export const portfolioVisitPrompt =
  "Visit destinations to mark them unlocked and build up your portfolio.";

const tips = {
  Bucketlist:
    "Save destinations to find them later. Hold a card or tap Select to manage several saved places together.",
  Portfolio: portfolioVisitPrompt + " Destination check-ins are coming soon.",
} as const;
const icons: Record<keyof typeof tips, IconName> = {
  Bucketlist: "bucket",
  Portfolio: "pin",
};

export function FeatureHelp({
  feature,
}: {
  feature: keyof typeof tips | "Itineraries";
}) {
  const [open, setOpen] = useState(false);
  if (feature === "Itineraries")
    return (
      <RoundAction
        icon="info"
        label="Itinerary tips"
        onPress={() =>
          router.push({
            pathname: "/feature-tips",
            params: { topic: "itinerary" },
          })
        }
      />
    );
  return (
    <>
      <RoundAction
        icon="info"
        label={feature + " tips"}
        onPress={() => setOpen(true)}
      />
      {open && (
        <InfoDialog
          title={feature + " tips"}
          message={tips[feature]}
          icon={icons[feature]}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
