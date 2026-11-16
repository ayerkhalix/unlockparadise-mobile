import { DarkTheme, DefaultTheme, ThemeProvider, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppThemeProvider, radius, useAppTheme } from "@/theme";
import { DataProvider } from "@/lib/query/provider";
import { StartupGate } from "@/lib/startup/gate";
import { useWindowDimensions } from "react-native";

export const unstable_settings = { anchor: "(tabs)" };

function Navigation() {
  const { colors, scheme } = useAppTheme();
  const { fontScale, height } = useWindowDimensions();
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
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="link-preview" options={{ title: "App link" }} />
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
        <Stack.Screen name="place/[id]" options={{ title: "Destination" }} />
        <Stack.Screen
          name="trip/[id]"
          options={{ title: "Trip planner", headerShadowVisible: false }}
        />
        <Stack.Screen
          name="gallery/[id]"
          options={{ title: "Photos", presentation: "fullScreenModal" }}
        />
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
