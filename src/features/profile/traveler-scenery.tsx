import { useAppTheme } from "@/theme";
import type { TravelerBadgeKind } from "@/lib/traveler-theme";
import { TravelerVectorScene } from "./traveler-vector-scene";

export function TravelerScenery({
  theme,
  variant = "panel",
}: {
  theme: TravelerBadgeKind;
  variant?: "panel" | "bucketlist" | "portfolio";
}) {
  const { scheme } = useAppTheme();
  const bucket = variant === "bucketlist";
  const memories = variant === "portfolio";

  return (
    <TravelerVectorScene
      kind={theme}
      style={{
        position: "absolute",
        right: 0,
        bottom: 0,
        width: bucket ? "58%" : "52%",
        height: memories ? "85%" : "100%",
        maxWidth: 200,
        opacity: scheme === "dark" ? 0.19 : 0.26,
      }}
    />
  );
}
