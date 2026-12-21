import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  Stack,
  usePathname,
  useRootNavigationState,
  router,
  type Href,
} from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppThemeProvider, loadingMotion, radius, useAppTheme } from "@/theme";
import { FeatureHelp } from "@/components/feature-help";
import { AppDialogProvider } from "@/components/app-dialog";
import { BucketlistFlightProvider } from "@/features/saved/bucketlist-flight";
import {
  AccountWelcomeDialog,
  useAccountWelcome,
} from "@/features/profile/account-welcome";
import { useTravelerDiscoveryPrompt } from "@/features/profile/profile-queries";
import { DataProvider } from "@/lib/query/provider";
import { StartupGate } from "@/lib/startup/gate";
import { useWelcome, welcomeStore } from "@/lib/startup/welcome-store";
import { welcomePending } from "@/lib/startup/welcome-state";
import { Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import {
  LoadingMotionProvider,
  useReducedLoadingMotion,
} from "@/lib/loading-motion";
import { LaunchUnlock } from "@/features/welcome/launch-unlock";
import {
  LaunchInProgress,
  MapSurfaceReady,
  WelcomeSurfaceReady,
} from "@/lib/startup/map-surface";
import { persistentTab } from "@/lib/startup/last-tab";
import { TabPreparation } from "@/lib/startup/tab-preparation";
import { PushIntegration } from "@/features/notifications/push-integration";

export const unstable_settings = { anchor: "(tabs)" };

// Expo Router may wrap the app stack in its own slot navigator.
type RouteTree = {
  index?: number;
  routes: readonly { key?: string; state?: RouteTree }[];
};
function activeScreenLaidOut(
  state: RouteTree | undefined,
  laidOut: string[],
): boolean {
  if (!state) return false;
  const route = state.routes[state.index ?? 0];
  return (
    !!route &&
    ((!!route.key && laidOut.includes(route.key)) ||
      activeScreenLaidOut(route.state, laidOut))
  );
}

function Navigation() {
  const { colors, scheme, typography, fontsSettled } = useAppTheme();
  const { fontScale, height } = useWindowDimensions();
  const path = usePathname();
  const { record, replay, pendingRoute } = useWelcome();
  const needsWelcome = welcomePending(record);
  const reduced = useReducedLoadingMotion();
  const [hasLayout, setHasLayout] = useState(false);
  const [mapSurface, setMapSurface] = useState(false);
  const markMapSurface = useCallback(() => setMapSurface(true), []);
  const [welcomeSurface, setWelcomeSurface] = useState(false);
  const markWelcomeSurface = useCallback(() => setWelcomeSurface(true), []);
  const splashHidden = useRef(false);
  const [overlayPainted, setOverlayPainted] = useState(false);
  const [splashDismissed, setSplashDismissed] = useState(false);
  const [laidOutRoutes, setLaidOutRoutes] = useState<string[]>([]);
  const navigation = useRootNavigationState();
  const currentRouteLaidOut = activeScreenLaidOut(navigation, laidOutRoutes);
  const launchReady = Boolean(
    splashDismissed &&
    fontsSettled &&
    currentRouteLaidOut &&
    !pendingRoute &&
    (needsWelcome
      ? path === "/welcome" && welcomeSurface
      : path !== "/" || mapSurface),
  );
  const onLogoPainted = useCallback(() => setOverlayPainted(true), []);
  const [launchFinished, setLaunchFinished] = useState(Platform.OS === "web");
  const finishLaunch = useCallback(() => setLaunchFinished(true), []);
  const tabsReady =
    Platform.OS !== "web" &&
    Boolean(persistentTab(path)) &&
    launchFinished &&
    !needsWelcome &&
    !replay &&
    !pendingRoute;
  const accountWelcome = useAccountWelcome(tabsReady, path);
  const quizWaiting = useTravelerDiscoveryPrompt(
    tabsReady && !accountWelcome.blocksPrompts,
  );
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
      (Platform.OS !== "web" && !overlayPainted) ||
      splashHidden.current
    )
      return;
    splashHidden.current = true;
    SplashScreen.hide();
    // Give the OS a frame to remove its splash and paint the closed lock.
    let nextFrame: number | undefined;
    const firstFrame = requestAnimationFrame(() => {
      nextFrame = requestAnimationFrame(() => setSplashDismissed(true));
    });
    return () => {
      cancelAnimationFrame(firstFrame);
      if (nextFrame !== undefined) cancelAnimationFrame(nextFrame);
    };
  }, [hasLayout, overlayPainted]);
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  return (
    <WelcomeSurfaceReady value={markWelcomeSurface}>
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
            {launchFinished && !needsWelcome && (
              <PushIntegration
                promptReady={
                  tabsReady &&
                  path === "/" &&
                  !accountWelcome.blocksPrompts &&
                  !quizWaiting
                }
              />
            )}
            {accountWelcome.dialog && (
              <AccountWelcomeDialog
                key={accountWelcome.dialog}
                kind={accountWelcome.dialog}
                onClose={accountWelcome.dismiss}
              />
            )}
            {tabsReady && (
              <TabPreparation browsing={path === "/destinations"} />
            )}
            <LaunchInProgress value={!launchFinished}>
              <Stack
                screenLayout={({ children, route }) => (
                  <>
                    {children}
                    {!launchFinished && (
                      <View
                        pointerEvents="none"
                        accessible={false}
                        style={styles.layoutProbe}
                        onLayout={() =>
                          setLaidOutRoutes((keys) =>
                            keys.includes(route.key)
                              ? keys
                              : [...keys, route.key],
                          )
                        }
                      />
                    )}
                  </>
                )}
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
                <Stack.Protected guard={needsWelcome}>
                  <Stack.Screen
                    name="welcome"
                    options={{ headerShown: false, gestureEnabled: false }}
                  />
                </Stack.Protected>
                <Stack.Protected guard={!needsWelcome}>
                  <Stack.Screen
                    name="(tabs)"
                    options={{ headerShown: false }}
                  />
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
                  <Stack.Screen name="about" options={{ headerShown: false }} />
                  <Stack.Screen
                    name="feature-tips"
                    options={{ title: "Tips", headerShadowVisible: false }}
                  />
                  <Stack.Screen
                    name="portfolio"
                    options={{
                      title: "Portfolio",
                      headerShadowVisible: false,
                      headerRight: () => <FeatureHelp feature="Portfolio" />,
                    }}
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
                    name="notification-inbox"
                    options={{ title: "Notifications" }}
                  />
                  <Stack.Screen
                    name="notifications"
                    options={{ title: "Notification preferences" }}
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
                    options={{
                      title: "Edit profile",
                      headerShadowVisible: false,
                    }}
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
                    options={{
                      title: "Membership",
                      headerShadowVisible: false,
                    }}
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
                      presentation: "fullScreenModal",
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
                    options={{
                      title: "Trip planner",
                      headerShadowVisible: false,
                    }}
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
            </LaunchInProgress>
            {!launchFinished && (
              <LaunchUnlock
                ready={launchReady}
                onPainted={onLogoPainted}
                onFinish={finishLaunch}
              />
            )}
          </View>
        </ThemeProvider>
      </MapSurfaceReady>
    </WelcomeSurfaceReady>
  );
}
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StartupGate>
        {(settings) => (
          <AppThemeProvider initialPreference={settings.appearance}>
            <DataProvider mapCatalog={settings.mapCatalog}>
              <AppDialogProvider>
                <BucketlistFlightProvider>
                  <LoadingMotionProvider>
                    <Navigation />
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

const styles = StyleSheet.create({
  layoutProbe: { position: "absolute", width: 1, height: 1 },
});
