import { useEffect, useRef, useState, type ReactNode } from "react";
import Storage from "./settings-storage";
import * as SplashScreen from "expo-splash-screen";
import { usePathname } from "expo-router";
import { classifyLink } from "./intent";
import { readBounded } from "./welcome-state";
import { welcomeStore } from "./welcome-store";

void SplashScreen.preventAutoHideAsync().catch(() => {});
type Settings = { appearance: "system" | "light" | "dark" };
export function StartupGate({
  children,
}: {
  children: (settings: Settings) => ReactNode;
}) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const path = usePathname();
  const initialPath = useRef(path);
  useEffect(() => {
    let active = true;
    if (classifyLink(initialPath.current).kind !== "map") welcomeStore.defer();
    void Promise.all([
      welcomeStore.load(),
      readBounded(() => Storage.getItem("upd.appearance"), 1200),
    ]).then(([, appearance]) => {
      if (active)
        setSettings({
          appearance:
            appearance === "dark" || appearance === "light"
              ? appearance
              : "system",
        });
    });
    return () => {
      active = false;
    };
  }, []);
  if (!settings) return null;
  return <>{children(settings)}</>;
}
