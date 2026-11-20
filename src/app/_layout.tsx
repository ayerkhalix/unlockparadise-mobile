import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  Stack,
  usePathname,
  router,
  type Href,
} from "expo-router";
import { useEffect } from "react";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppThemeProvider, radius, useAppTheme } from "@/theme";
import { DataProvider } from "@/lib/query/provider";
import { StartupGate } from "@/lib/startup/gate";
import { useWelcome, welcomeStore } from "@/lib/startup/welcome-store";
import { welcomePending } from "@/lib/startup/welcome-state";
import { useWindowDimensions } from "react-native";

export const unstable_settings = { anchor: "(tabs)" };

function Navigation() {
  const { colors, scheme, typography } = useAppTheme();
  const { fontScale, height } = useWindowDimensions();
  const path = usePathname();
  const { record, replay, pendingRoute } = useWelcome();
  const needsWelcome = welcomePending(record);
  useEffect(() => {
    if (
      !pendingRoute ||
      replay ||
      needsWelcome ||
      path === "/welcome" ||
      path === "/welcome-tour"
    )
      return;
    if (welcomeStore.takePendingRoute(pendingRoute))
      router.navigate(pendingRoute as Href);
  }, [needsWelcome, path, pendingRoute, replay]);
  useEffect(() => {
    if (!needsWelcome || path !== "/")
      void SplashScreen.hideAsync().catch(() => {});
  }, [needsWelcome, path]);
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          background: colors.background,
          card: colors.surface,
          text: colors.text,
          primary: colors.accent,
          border: colors.line,
        },
      }}
    >
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: typography.heading,
        }}
      >
        <Stack.Protected guard={needsWelcome}>
          <Stack.Screen
            name="welcome"
            options={{ headerShown: false, gestureEnabled: false }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!needsWelcome}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Protected guard={replay}>
            <Stack.Screen
              name="welcome-tour"
              options={{
                headerShown: false,
                presentation: "fullScreenModal",
                gestureEnabled: false,
              }}
            />
          </Stack.Protected>
          <Stack.Screen
            name="help"
            options={{ title: "Help", headerShadowVisible: false }}
          />
          <Stack.Screen
            name="feature-tips"
            options={{ title: "Feature tips", headerShadowVisible: false }}
          />
          <Stack.Screen name="merchandise" options={{ title: "Merchandise" }} />
          <Stack.Screen name="link-preview" options={{ title: "App link" }} />
          <Stack.Screen
            name="profile-settings"
            options={{ title: "Profile settings", headerShadowVisible: false }}
          />
          <Stack.Screen
            name="account-settings"
            options={{ title: "Account settings" }}
          />
          <Stack.Screen
            name="traveler-preferences"
            options={{ title: "Traveler preferences" }}
          />
          <Stack.Screen
            name="membership-details"
            options={{ title: "Membership details" }}
          />
          <Stack.Screen
            name="sign-in"
            options={{ title: "Account", presentation: "modal" }}
          />
          <Stack.Screen
            name="auth-result"
            options={{ title: "Account", presentation: "modal" }}
          />
          <Stack.Screen
            name="place-preview/[id]"
            options={{
              title: "Destination preview",
              presentation: "formSheet",
              sheetAllowedDetents: [0.48, 1],
              sheetInitialDetentIndex: fontScale >= 1.5 || height < 670 ? 1 : 0,
              sheetGrabberVisible: true,
              headerShown: false,
              sheetCornerRadius: radius.sheet,
              contentStyle: { backgroundColor: colors.surface },
            }}
          />
          <Stack.Screen
            name="place/[id]"
            options={{ title: "Destination", headerShown: false }}
          />
          <Stack.Screen
            name="place-reviews/[id]"
            options={{ title: "Reviews" }}
          />
          <Stack.Screen
            name="trip/[id]"
            options={{ title: "Trip planner", headerShadowVisible: false }}
          />
          <Stack.Screen
            name="trip-form"
            options={{
              title: "Itinerary details",
              presentation: "modal",
              headerShadowVisible: false,
            }}
          />
          <Stack.Screen
            name="trip-destinations"
            options={{ title: "Add destination", headerShadowVisible: false }}
          />
          <Stack.Screen
            name="trip-add-place"
            options={{
              title: "Add to itinerary",
              presentation: "modal",
              headerShadowVisible: false,
            }}
          />
          <Stack.Screen
            name="gallery/[id]"
            options={{
              title: "Photos",
              headerShown: false,
              presentation: "fullScreenModal",
              gestureEnabled: false,
              animation: "fade",
            }}
          />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StartupGate>
        {(settings) => (
          <AppThemeProvider initialPreference={settings.appearance}>
            <DataProvider>
              <Navigation />
            </DataProvider>
          </AppThemeProvider>
        )}
      </StartupGate>
    </GestureHandlerRootView>
  );
}
