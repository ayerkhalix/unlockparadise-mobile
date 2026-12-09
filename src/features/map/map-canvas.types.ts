import type { MapMetadata } from "@/lib/api/contracts";
import { spacing } from "@/theme";

export const mapAttributionClearance = spacing.lg + spacing.md;

export const discoveryAreaLabels: Record<string, string> = {
  "ppc-north": "Puerto North",
  "ppc-south": "Puerto South",
  "puerto-princesa": "Puerto Princesa City",
  "el-nido": "El Nido",
};

export type MapProblem =
  { kind: "tiles" } | { kind: "preview"; message: string };

export type MapCanvasProps = {
  mapAttempt: number;
  areas: MapMetadata["areas"];
  selectedArea: string;
  onSelectArea: (slug: string) => void;
  onAreaReveal: (slug: string) => void;
  onUnavailable: (problem?: MapProblem) => void;
  onReady: () => void;
  onSurfaceReady: () => void;
  startup: { online: boolean; catalogSettled: boolean };
  location?: [number, number];
  visible: boolean;
  overlayBottom: number;
};
