import { createContext, use, useState, type PropsWithChildren } from "react";
import { Platform, useColorScheme } from "react-native";
import { useFonts } from "expo-font";
import Storage from "expo-sqlite/kv-store";

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  page: 20,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;
export const typography = {
  title: { fontSize: 28, fontWeight: "700" as const, lineHeight: 34 },
  section: { fontSize: 21, fontWeight: "600" as const, lineHeight: 28 },
  body: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 14, fontWeight: "600" as const, lineHeight: 20 },
  caption: { fontSize: 13, lineHeight: 19 },
} as const;
export const radius = { control: 14, card: 16, sheet: 24, pill: 999 } as const;
export const floating = {
  shadowColor: "#061f30",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.16,
  shadowRadius: 12,
  elevation: 4,
} as const;
export const palette = {
  dark: {
    background: "#081a27",
    surface: "#102838",
    raised: "#183647",
    text: "#f7f8f4",
    muted: "#bfd1db",
    line: "#365362",
    accent: "#84ded6",
    onAccent: "#08252b",
    action: "#80ded4",
    onAction: "#082733",
    glass: "rgba(16,40,56,0.97)",
    gold: "#dfc18a",
    danger: "#ffb4a9",
  },
  light: {
    background: "#f6f8f7",
    surface: "#ffffff",
    raised: "#e3f3f0",
    text: "#10263a",
    muted: "#495e71",
    line: "#d9e4e8",
    accent: "#087472",
    onAccent: "#ffffff",
    action: "#80ded4",
    onAction: "#082733",
    glass: "rgba(252,254,253,0.97)",
    gold: "#71511b",
    danger: "#a3352f",
  },
} as const;
export const brand = {
  explorer: "#78b5f5",
  explorerPlus: "#d4a344",
  photoPanel: "#ffffff",
  photoInk: "#10263a",
  photoMuted: "#495e71",
  mapWater: "#092c40",
  mapChrome: "#0a3044",
  mapText: "#f5fbfa",
  mapPin: "#079d9b",
  goldWash: "#f8e2b5",
  goldInk: "#66450e",
} as const;
export type Appearance = "system" | "light" | "dark";
const ThemeContext = createContext<{
  scheme: "light" | "dark";
  colors: typeof palette.light | typeof palette.dark;
  preference: Appearance;
  setPreference: (value: Appearance) => void;
  editorial: string;
} | null>(null);

export function AppThemeProvider({
  children,
  initialPreference = "system",
}: PropsWithChildren<{ initialPreference?: Appearance }>) {
  const system = useColorScheme();
  const [fontReady] = useFonts({
    ParadiseSerif: require("../../assets/brand/SourceSerif4-Semibold.otf"),
  });
  const [preference, setPreferenceState] =
    useState<Appearance>(initialPreference);
  const setPreference = (value: Appearance) => {
    setPreferenceState(value);
    void Storage.setItem("upd.appearance", value).catch(() => {});
  };
  const scheme =
    preference === "system"
      ? system === "dark"
        ? "dark"
        : "light"
      : preference;
  return (
    <ThemeContext
      value={{
        scheme,
        colors: palette[scheme],
        preference,
        setPreference,
        editorial: fontReady
          ? "ParadiseSerif"
          : Platform.OS === "ios"
            ? "Georgia"
            : "serif",
      }}
    >
      {children}
    </ThemeContext>
  );
}

export function useAppTheme() {
  const theme = use(ThemeContext);
  if (!theme) throw new Error("AppThemeProvider is required.");
  return theme;
}
