import { useState } from "react";
import { RoundAction } from "./round-action";
import { InfoDialog } from "./info-dialog";
import type { IconName } from "./icon";

export const portfolioVisitPrompt =
  "Visit destinations to mark them unlocked and build up your portfolio.";

const tips = {
  Itineraries:
    "Choose an area, then add destinations to each day. Add notes or times to each stop and use My route to see how your stops fit together.",
  Bucketlist:
    "Save destinations to find them later. Hold a card or tap Select to manage several saved places together.",
  Portfolio: portfolioVisitPrompt + " Destination check-ins are coming soon.",
} as const;
const icons: Record<keyof typeof tips, IconName> = {
  Itineraries: "trips",
  Bucketlist: "bucket",
  Portfolio: "pin",
};

export function FeatureHelp({ feature }: { feature: keyof typeof tips }) {
  const [open, setOpen] = useState(false);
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
