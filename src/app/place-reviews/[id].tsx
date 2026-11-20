import { Redirect, useLocalSearchParams } from "expo-router";

export default function ReviewsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return typeof id === "string" ? (
    <Redirect
      href={{ pathname: "/place/[id]", params: { id, section: "reviews" } }}
    />
  ) : (
    <Redirect href="/" />
  );
}
