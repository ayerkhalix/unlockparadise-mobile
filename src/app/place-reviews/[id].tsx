import { useLocalSearchParams } from "expo-router";
import { DestinationReviews } from "@/features/reviews/destination-reviews";

export default function ReviewsRoute() {
  const { id } = useLocalSearchParams();
  return <DestinationReviews id={id} />;
}
