import { useLocalSearchParams } from "expo-router";
import { TripDestinationsScreen } from "@/features/trips/trip-destinations";
export default function TripDestinationsRoute() {
  const { id, day, mode } = useLocalSearchParams();
  return <TripDestinationsScreen id={id} day={day} mode={mode} />;
}
