import { createContext, use, useState, type PropsWithChildren } from "react";
import { useColorScheme } from "react-native";
import { useFonts } from "expo-font";
import Storage from "@/lib/startup/settings-storage";
import {
  platformTypography,
  webTypefaceAssets,
  webTypography,
} from "./typefaces";

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  page: 20,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;
export const radius = { control: 14, card: 16, sheet: 24, pill: 999 } as const;
export const motion = {
  sheet: { stiffness: 280, damping: 32, mass: 1, overshootClamping: true },
  feedback: 110,
  reveal: 180,
} as const;
export const loadingMotion = {
  indicatorDelay: 180,
  compassCycle: 2200,
  skeletonPulse: 1250,
  contentFade: 180,
  mapReveal: 370,
  mapBreath: 2100,
  markerReveal: 205,
  markerStagger: 50,
  detailTransition: 220,
} as const;
export const tutorialMotion = {
  discover: 700,
  explore: 1650,
  plan: 1800,
  hint: 170,
} as const;
export const floating = {
  shadowColor: "#061f30",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.12,
  shadowRadius: 8,
  elevation: 2,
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
    action: "#80ded4",
    onAction: "#082733",
    gold: "#dfc18a",
    rating: "#ffd16b",
    liked: "#ff7787",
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
    action: "#087472",
    onAction: "#ffffff",
    gold: "#71511b",
    rating: "#855900",
    liked: "#ae2342",
    danger: "#a3352f",
  },
} as const;
export const brand = {
  explorer: "#78b5f5",
  explorerPlus: "#d4a344",
  photoPanel: "#ffffff",
  launcherTeal: "#008b88",
  photoInk: "#10263a",
  photoMuted: "#495e71",
  mapWater: "#092c40",
  mapOcean: "#07111d",
  mapPin: "#079d9b",
  goldWash: "#f8e2b5",
  goldInk: "#66450e",
  unread: "#d9413d",
} as const;
export const filterAccent = {
  light: palette.light.accent,
  dark: "#86d8c8",
} as const;
export const guideSurface = {
  light: {
    paper: palette.light.surface,
    ink: palette.light.text,
    muted: palette.light.muted,
    accent: palette.light.accent,
    line: palette.light.line,
    quiet: palette.light.background,
    raised: palette.light.raised,
    danger: palette.light.danger,
  },
  dark: {
    paper: palette.dark.surface,
    ink: palette.dark.text,
    muted: palette.dark.muted,
    accent: palette.dark.accent,
    line: palette.dark.line,
    quiet: palette.dark.background,
    raised: palette.dark.raised,
    danger: palette.dark.danger,
  },
} as const;
export type Appearance = "system" | "light" | "dark";
const ThemeContext = createContext<{
  scheme: "light" | "dark";
  colors: typeof palette.light | typeof palette.dark;
  preference: Appearance;
  setPreference: (value: Appearance) => void;
  fontsReady: boolean;
  fontsSettled: boolean;
  typography: typeof webTypography;
} | null>(null);

export function AppThemeProvider({
  children,
  initialPreference = "system",
}: PropsWithChildren<{ initialPreference?: Appearance }>) {
  const system = useColorScheme();
  const [fontsReady, fontError] = useFonts(webTypefaceAssets);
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
        fontsReady,
        fontsSettled: fontsReady || Boolean(fontError),
        typography: fontsReady ? webTypography : platformTypography,
      }}
    >
      {children}
    </ThemeContext>
  );
}

export function AppThemeSurface({
  scheme,
  children,
}: PropsWithChildren<{ scheme: "light" | "dark" }>) {
  const theme = useAppTheme();
  return (
    <ThemeContext value={{ ...theme, scheme, colors: palette[scheme] }}>
      {children}
    </ThemeContext>
  );
}

export function useAppTheme() {
  const theme = use(ThemeContext);
  if (!theme) throw new Error("AppThemeProvider is required.");
  return theme;
}
