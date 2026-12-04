import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  Stack,
  usePathname,
  router,
  type Href,
} from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppThemeProvider, loadingMotion, radius, useAppTheme } from "@/theme";
import { AppDialogProvider } from "@/components/app-dialog";
import { BucketlistFlightProvider } from "@/features/saved/bucketlist-flight";
import { useTravelerDiscoveryPrompt } from "@/features/profile/profile-queries";
import { DataProvider } from "@/lib/query/provider";
import { StartupGate } from "@/lib/startup/gate";
import { useWelcome, welcomeStore } from "@/lib/startup/welcome-store";
import { welcomePending } from "@/lib/startup/welcome-state";
import { Platform, View, useWindowDimensions } from "react-native";
import {
  LoadingMotionProvider,
  useReducedLoadingMotion,
} from "@/lib/loading-motion";
import Storage from "@/lib/startup/settings-storage";
import { MapSurfaceReady } from "@/lib/startup/map-surface";
import {
  lastTabKey,
  persistentTab,
  type PersistentTab,
} from "@/lib/startup/last-tab";

export const unstable_settings = { anchor: "(tabs)" };

function Navigation({ lastTab }: { lastTab?: PersistentTab }) {
  const { colors, scheme, typography } = useAppTheme();
  const { fontScale, height } = useWindowDimensions();
  const path = usePathname();
  const { record, replay, pendingRoute, entryOffered } = useWelcome();
  const needsWelcome = welcomePending(record);
  const reduced = useReducedLoadingMotion();
  const [hasLayout, setHasLayout] = useState(false);
  const [mapSurface, setMapSurface] = useState(false);
  const markMapSurface = useCallback(() => setMapSurface(true), []);
  const splashHidden = useRef(false);
  const [restoringTab, setRestoringTab] = useState(Boolean(lastTab));
  const dispatchedRestore = useRef(false);
  useTravelerDiscoveryPrompt(
    Platform.OS !== "web" &&
      Boolean(persistentTab(path)) &&
      hasLayout &&
      !restoringTab &&
      !needsWelcome &&
      !replay &&
      !entryOffered &&
      !pendingRoute,
  );
  if (restoringTab && (needsWelcome || pendingRoute || path !== "/"))
    setRestoringTab(false);
  useEffect(() => {
    if (!restoringTab || !lastTab) return;
    if (!hasLayout) return;
    if (!dispatchedRestore.current) {
      dispatchedRestore.current = true;
      router.replace(lastTab);
    }
    const watchdog = setTimeout(() => setRestoringTab(false), 650);
    return () => clearTimeout(watchdog);
  }, [hasLayout, lastTab, restoringTab]);
  useEffect(() => {
    const tab = persistentTab(path);
    if (Platform.OS !== "web" && tab && !needsWelcome && !restoringTab)
      void Storage.setItem(lastTabKey, tab).catch(() => {});
  }, [needsWelcome, path, restoringTab]);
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
    if (
      !hasLayout ||
      restoringTab ||
      (needsWelcome && path === "/") ||
      splashHidden.current
    )
      return;
    const hide = () => {
      splashHidden.current = true;
      void SplashScreen.hideAsync().catch(() => {});
    };
    if (Platform.OS !== "web" && path === "/" && !pendingRoute && !mapSurface) {
      // Hand off to the bundled coastline when it is painted. This never
      // waits for satellite tiles, metadata, or a successful image decode.
      const timeout = setTimeout(hide, 850);
      return () => clearTimeout(timeout);
    }
    hide();
  }, [hasLayout, mapSurface, needsWelcome, path, pendingRoute, restoringTab]);
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  return (
    <MapSurfaceReady value={markMapSurface}>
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
        <View
          style={{ flex: 1, backgroundColor: colors.background }}
          onLayout={() => setHasLayout(true)}
        >
          <StatusBar style={scheme === "dark" ? "light" : "dark"} />
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: colors.background },
              headerStyle: { backgroundColor: colors.background },
              headerTintColor: colors.text,
              headerTitleStyle: { ...typography.heading, fontSize: 17 },
              headerBackButtonDisplayMode: "minimal",
              animation: reduced ? "none" : "default",
              animationDuration: loadingMotion.detailTransition,
            }}
          >
            <Stack.Protected guard={needsWelcome || entryOffered}>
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
                options={{ title: "Tips", headerShadowVisible: false }}
              />
              <Stack.Screen
                name="portfolio"
                options={{ title: "Portfolio", headerShadowVisible: false }}
              />
              <Stack.Screen
                name="merchandise"
                options={{ title: "Merchandise" }}
              />
              <Stack.Screen
                name="link-preview"
                options={{ title: "App link" }}
              />
              <Stack.Screen
                name="profile-settings"
                options={{
                  title: "Profile settings",
                  headerShadowVisible: false,
                }}
              />
              <Stack.Screen
                name="account-settings"
                options={{ title: "Edit profile", headerShadowVisible: false }}
              />
              <Stack.Screen
                name="traveler-preferences"
                options={{
                  title: "Traveler preferences",
                  headerShadowVisible: false,
                }}
              />
              <Stack.Screen
                name="traveler-discovery"
                options={{
                  title: "Traveler Identity",
                  headerShadowVisible: false,
                }}
              />
              <Stack.Screen
                name="membership-details"
                options={{ title: "Membership", headerShadowVisible: false }}
              />
              <Stack.Screen
                name="membership-checkout"
                options={{ title: "Checkout", headerShadowVisible: false }}
              />
              <Stack.Screen
                name="sign-in"
                options={{
                  title: "Sign in",
                  headerShown: false,
                  presentation: "modal",
                }}
              />
              <Stack.Screen
                name="sign-in-email"
                options={{ title: "Sign in", headerShown: false }}
              />
              <Stack.Screen
                name="sign-up"
                options={{ title: "Sign up", headerShadowVisible: false }}
              />
              <Stack.Screen
                name="sign-up-email"
                options={{ title: "Create account", headerShown: false }}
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
                  sheetInitialDetentIndex:
                    fontScale >= 1.5 || height < 670 ? 1 : 0,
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
                options={{
                  title: "Add destination",
                  headerShadowVisible: false,
                }}
              />
              <Stack.Screen
                name="trip-add-place"
                options={{
                  title: "Add to Itinerary",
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
                  animation: reduced ? "none" : "fade",
                }}
              />
            </Stack.Protected>
          </Stack>
        </View>
      </ThemeProvider>
    </MapSurfaceReady>
  );
}
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StartupGate>
        {(settings) => (
          <AppThemeProvider initialPreference={settings.appearance}>
            <DataProvider>
              <AppDialogProvider>
                <BucketlistFlightProvider>
                  <LoadingMotionProvider>
                    <Navigation lastTab={settings.lastTab} />
                  </LoadingMotionProvider>
                </BucketlistFlightProvider>
              </AppDialogProvider>
            </DataProvider>
          </AppThemeProvider>
        )}
      </StartupGate>
    </GestureHandlerRootView>
  );
}
