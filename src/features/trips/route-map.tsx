import { View } from "react-native";
import { StatusPanel } from "@/components/status-panel";
export type RoutePoint = { number: number; coordinates: [number, number] };
export function RouteMap(_: { points: RoutePoint[] }) {
  return (
    <View>
      <StatusPanel title="Route map is available in the mobile app" />
    </View>
  );
}
