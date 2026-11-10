import { Stack } from "expo-router";
import { useAppTheme } from "@/theme";
export function FeatureStack({
  title,
  headerShown = true,
}: {
  title: string;
  headerShown?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Stack
      screenOptions={{
        title,
        headerShown,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: "600" },
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
