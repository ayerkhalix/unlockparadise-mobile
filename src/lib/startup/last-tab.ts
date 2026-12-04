export const lastTabKey = "upd.last-tab.v1";

const tabs = ["/", "/destinations", "/trips", "/saved", "/profile"] as const;
export type PersistentTab = (typeof tabs)[number];

export function persistentTab(path?: string | null): PersistentTab | undefined {
  return tabs.find((tab) => tab === path);
}

export function restoreTab(
  initialPath: string,
  openedFromLink: boolean,
  saved?: string | null,
) {
  if (openedFromLink || initialPath !== "/") return undefined;
  const tab = persistentTab(saved);
  return tab === "/" ? undefined : tab;
}
