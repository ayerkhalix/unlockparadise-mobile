import { StatusPanel } from "@/components/status-panel";

export type DestinationMapProps = {
  destination: [number, number];
  accessPoints: { latitude: number; longitude: number; name: string }[];
};

export function DestinationMap(_props: DestinationMapProps) {
  return (
    <StatusPanel
      inset={false}
      title="Interactive destination map is available in the mobile app"
    />
  );
}
