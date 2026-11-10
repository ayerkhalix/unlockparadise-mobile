import { createContext, use, useState, type PropsWithChildren } from "react";
import { useColorScheme } from "react-native";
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
export const radius = { control: 10, card: 16 } as const;
export const palette = {
  dark: {
    background: "#081823",
    surface: "#102732",
    raised: "#18333e",
    text: "#f4f4eb",
    muted: "#b4c6cb",
    line: "#36515b",
    accent: "#83d9c6",
    onAccent: "#08252b",
    gold: "#dfc18a",
    danger: "#ffb4a9",
  },
  light: {
    background: "#f7f4ed",
    surface: "#fffdf8",
    raised: "#e7eee7",
    text: "#183d42",
    muted: "#52696b",
    line: "#cbd3cb",
    accent: "#14665f",
    onAccent: "#ffffff",
    gold: "#71511b",
    danger: "#a3352f",
  },
} as const;
export const brand = {
  explorer: "#78b5f5",
  explorerPlus: "#d4a344",
  photoPanel: "#ffffff",
  photoInk: "#183d42",
  photoMuted: "#52696b",
  mapWater: "#102732",
} as const;
export type Appearance = "system" | "light" | "dark";
const ThemeContext = createContext<{
  scheme: "light" | "dark";
  colors: typeof palette.light | typeof palette.dark;
  preference: Appearance;
  setPreference: (value: Appearance) => void;
} | null>(null);

export function AppThemeProvider({
  children,
  initialPreference = "system",
}: PropsWithChildren<{ initialPreference?: Appearance }>) {
  const system = useColorScheme();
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
      value={{ scheme, colors: palette[scheme], preference, setPreference }}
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
