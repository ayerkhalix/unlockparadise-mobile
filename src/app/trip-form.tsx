import { useLocalSearchParams } from "expo-router";
import { TripFormScreen } from "@/features/trips/trip-form";
export default function TripFormRoute() {
  const { id, mode } = useLocalSearchParams();
  return <TripFormScreen id={id} setAreaOnly={mode === "set-area"} />;
}
