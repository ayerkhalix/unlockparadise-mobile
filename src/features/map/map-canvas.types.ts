import type { MapMetadata } from "@/lib/api/contracts";
import type { TipRect } from "@/lib/tutorial/placement";
export type MapCanvasProps = {
  areas: MapMetadata["areas"];
  selectedArea: string;
  onSelectArea: (slug: string) => void;
  onUnavailable: (reason: string) => void;
  location?: [number, number];
  visible: boolean;
  overlayTop: number;
  overlayBottom: number;
  onTipMarker?: (marker: TipRect | undefined) => void;
};
