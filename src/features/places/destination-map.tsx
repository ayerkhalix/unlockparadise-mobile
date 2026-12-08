import { Action } from "@/components/action";

export type DestinationMapProps = {
  destination: [number, number];
  onOpenMaps: () => void;
  accessPoints: { latitude: number; longitude: number; name: string }[];
};

export function DestinationMap({ onOpenMaps }: DestinationMapProps) {
  return (
    <Action label="Open in Maps" trailingIcon="pin" onPress={onOpenMaps} />
  );
}
