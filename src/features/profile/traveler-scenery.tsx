import { useAppTheme } from "@/theme";
import type { TravelerBadgeKind } from "@/lib/traveler-theme";
import { TravelerVectorScene } from "./traveler-vector-scene";

export function TravelerScenery({
  theme,
  variant = "panel",
}: {
  theme: TravelerBadgeKind;
  variant?: "panel" | "collection-tab" | "bucketlist" | "portfolio";
}) {
  const { scheme } = useAppTheme();
  const tab = variant === "collection-tab";
  const bucket = variant === "bucketlist";
  const memories = variant === "portfolio";

  return (
    <TravelerVectorScene
      kind={theme}
      style={{
        position: "absolute",
        right: 0,
        bottom: 0,
        width: tab || bucket ? "58%" : "52%",
        height: memories ? "85%" : "100%",
        maxWidth: tab ? 128 : 200,
        opacity: tab ? 0.32 : scheme === "dark" ? 0.19 : 0.26,
      }}
    />
  );
}
