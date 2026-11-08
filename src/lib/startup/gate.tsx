import { useEffect, useState, type ReactNode } from "react";
import Storage from "expo-sqlite/kv-store";
import * as SplashScreen from "expo-splash-screen";
import { parseWelcome } from "./intent";

void SplashScreen.preventAutoHideAsync().catch(() => {});
type Settings = { appearance: "system" | "light" | "dark" };
export function StartupGate({
  children,
}: {
  children: (settings: Settings) => ReactNode;
}) {
  const [settings, setSettings] = useState<Settings | null>(null);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) setSettings({ appearance: "system" });
    }, 1500);
    void Promise.all([
      Storage.getItem("upd.welcome.v1"),
      Storage.getItem("upd.appearance"),
    ])
      .then(([welcome, appearance]) => {
        parseWelcome(welcome); // S4 uses this record; S0 never marks the tour completed.
        if (active)
          setSettings({
            appearance:
              appearance === "dark" || appearance === "light"
                ? appearance
                : "system",
          });
      })
      .catch(() => {
        if (active) setSettings({ appearance: "system" });
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);
  useEffect(() => {
    if (settings) void SplashScreen.hideAsync().catch(() => {});
  }, [settings]);
  if (!settings) return null;
  return <>{children(settings)}</>;
}
