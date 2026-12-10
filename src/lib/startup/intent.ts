import { config } from "../api/config";

export type WelcomeState =
  "unseen" | "in-progress" | "completed" | "skipped" | "deferred-by-link";
export const welcomeSlides = [0, 1, 2, 3, 4, 5, 6] as const;
export const lastWelcomeSlide = welcomeSlides[welcomeSlides.length - 1];
export type WelcomeRecord = {
  version: 1;
  state: WelcomeState;
  slide: (typeof welcomeSlides)[number];
};
export const emptyWelcome: WelcomeRecord = {
  version: 1,
  state: "unseen",
  slide: 0,
};
export function readWelcome(raw: string | null): WelcomeRecord | undefined {
  if (raw === null) return emptyWelcome;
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
      welcomeSlides.includes(value.slide)
    )
      return { version: 1, state: value.state, slide: value.slide };
  } catch {
    /* Corrupt non-sensitive preferences must never trap startup. */
  }
  return undefined;
}

export function parseWelcome(raw: string | null): WelcomeRecord {
  return readWelcome(raw) ?? emptyWelcome;
}
export type LaunchIntent = {
  kind:
    | "map"
    | "profile"
    | "saved"
    | "trips"
    | "auth"
    | "destination"
    | "destinations";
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
    const configuredDestination =
      url.origin === config.apiBaseUrl && url.pathname.startsWith("/place/");
    if (
      !native &&
      !(
        url.protocol === "https:" &&
        (configuredDestination ||
          [
            "https://unlockparadise.ph",
            "https://www.unlockparadise.ph",
            "https://unlockparadise-staging.vercel.app",
          ].includes(url.origin))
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
    if (/^\/destinations\/?$/.test(path))
      return { kind: "destinations", route: "/destinations" };
    const trip =
      /^\/trip\/([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})\/?$/i.exec(path);
    if (trip) return { kind: "trips", route: `/trip/${trip[1].toLowerCase()}` };
    if (/^\/(trips|itineraries)\/?$/.test(path))
      return { kind: "trips", route: "/trips" };
    if (/^\/portfolio\/?$/.test(path))
      return { kind: "saved", route: "/portfolio" };
    if (/^\/(saved|bucketlist)\/?$/.test(path))
      return { kind: "saved", route: "/saved" };
    if (/^\/(profile|account)\/?$/.test(path))
      return { kind: "profile", route: "/profile" };
    return fallback;
  } catch {
    return fallback;
  }
}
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
