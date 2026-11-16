import { useLocalSearchParams } from "expo-router";
import { TripPlannerScreen } from "@/features/trips/planner-screen";

export default function TripRoute() {
  const { id } = useLocalSearchParams();
  return <TripPlannerScreen id={id} />;
}
