import type { MapMetadata } from "@/lib/api/contracts";
export type MapCanvasProps = {
  areas: MapMetadata["areas"];
  selectedArea: string;
  onSelectArea: (slug: string) => void;
  onUnavailable: (reason: string) => void;
  location?: [number, number];
  visible: boolean;
  overlayTop: number;
  overlayBottom: number;
};
