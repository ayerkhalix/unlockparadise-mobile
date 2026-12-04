import { Redirect, useLocalSearchParams } from "expo-router";
export default function PlacePreview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return id ? (
    <Redirect href={{ pathname: "/place/[id]", params: { id } }} />
  ) : (
    <Redirect href="/destinations" />
  );
}
