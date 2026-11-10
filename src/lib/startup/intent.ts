export type WelcomeState =
  "unseen" | "in-progress" | "completed" | "skipped" | "deferred-by-link";
export type WelcomeRecord = {
  version: 1;
  state: WelcomeState;
  slide: 0 | 1 | 2;
};
export const emptyWelcome: WelcomeRecord = {
  version: 1,
  state: "unseen",
  slide: 0,
};
export function parseWelcome(raw: string | null): WelcomeRecord {
  try {
    const value = JSON.parse(raw || "null");
    if (
      value?.version === 1 &&
      [
        "unseen",
        "in-progress",
        "completed",
        "skipped",
        "deferred-by-link",
      ].includes(value.state) &&
      [0, 1, 2].includes(value.slide)
    )
      return value;
  } catch {
    /* Corrupt non-sensitive preferences must never trap startup. */
  }
  return emptyWelcome;
}
export type LaunchIntent = {
  kind: "map" | "profile" | "saved" | "trips" | "auth" | "destination";
  route: string;
};
export function classifyLink(value: string): LaunchIntent {
  const fallback: LaunchIntent = { kind: "map", route: "/" };
  try {
    if (/[\\\r\n\u0000-\u001f]/.test(value) || value.startsWith("//"))
      return fallback;
    const url = new URL(value, "https://unlockparadise.ph");
    if (url.username || url.password) return fallback;
    const native = url.protocol === "unlockparadise:";
    if (
      !native &&
      !(
        url.protocol === "https:" &&
        [
          "unlockparadise.ph",
          "www.unlockparadise.ph",
          "unlockparadise-staging.vercel.app",
        ].includes(url.hostname)
      )
    )
      return fallback;
    const path = native ? `/${url.hostname}${url.pathname}` : url.pathname;
    if (
      /^\/auth\/(callback|confirm)\/?$/.test(path) ||
      /^\/reset-password\/?$/.test(path)
    )
      return { kind: "auth", route: "/link-preview?kind=auth" };
    const destination = /^\/place\/([a-zA-Z0-9-]{1,120})\/?$/.exec(path);
    if (destination)
      return { kind: "destination", route: `/place/${destination[1]}` };
    if (/^\/(trips|itineraries)\/?$/.test(path))
      return { kind: "trips", route: "/trips" };
    if (/^\/(saved|bucketlist|portfolio)\/?$/.test(path))
      return { kind: "saved", route: "/saved" };
    if (/^\/(profile|account)\/?$/.test(path))
      return { kind: "profile", route: "/profile" };
    return fallback;
  } catch {
    return fallback;
  }
}
/** S4 enables the welcome; S0 deliberately leaves an unseen record unseen. */
export function resolveStartup(
  record: WelcomeRecord,
  intent: LaunchIntent,
  welcomeEnabled: boolean,
) {
  if (intent.kind !== "map") return intent.route;
  if (welcomeEnabled && ["unseen", "in-progress"].includes(record.state))
    return "/welcome";
  return "/";
}
