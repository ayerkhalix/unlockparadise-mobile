import { useLocalSearchParams } from "expo-router";
import { TripPlannerScreen } from "@/features/trips/planner-screen";

export default function TripRoute() {
  const { id, day, stop } = useLocalSearchParams();
  return <TripPlannerScreen id={id} requestedDay={day} requestedStop={stop} />;
}
