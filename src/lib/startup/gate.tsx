import { useEffect, useRef, useState, type ReactNode } from "react";
import Storage from "./settings-storage";
import * as SplashScreen from "expo-splash-screen";
import { usePathname } from "expo-router";
import { Platform } from "react-native";
import {
  readMapCatalogCache,
  type CachedMapCatalog,
} from "@/lib/query/map-catalog-cache";
import { classifyLink } from "./intent";
import { readBounded } from "./welcome-state";
import { welcomeStore } from "./welcome-store";

// The JS overlay already paints the same artwork. A second native fade
// would cover the hinge motion while the first screen is being revealed.
SplashScreen.setOptions({ duration: 0, fade: false });
void SplashScreen.preventAutoHideAsync().catch(() => {});
type Settings = {
  appearance: "system" | "light" | "dark";
  mapCatalog?: CachedMapCatalog;
};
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
    const opensMap = classifyLink(initialPath.current).kind === "map";
    if (!opensMap) welcomeStore.defer();
    void Promise.all([
      welcomeStore.load(),
      readBounded(() => Storage.getItem("upd.appearance"), 1200),
      opensMap && Platform.OS !== "web"
        ? readBounded(readMapCatalogCache, 200)
        : undefined,
    ]).then(([, appearance, mapCatalog]) => {
      if (active)
        setSettings({
          appearance:
            appearance === "dark" || appearance === "light"
              ? appearance
              : "system",
          mapCatalog,
        });
    });
    return () => {
      active = false;
    };
  }, []);
  if (!settings) return null;
  return <>{children(settings)}</>;
}
