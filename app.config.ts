import type { ConfigContext, ExpoConfig } from "expo/config";
import { existsSync } from "node:fs";

export default ({ config }: ConfigContext): ExpoConfig => {
  const projectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID || config.extra?.eas?.projectId;
  const site = new URL(
    process.env.EXPO_PUBLIC_API_BASE_URL ||
      "https://unlockparadise-staging.vercel.app",
  );
  const linkHost =
    site.protocol === "https:" && !site.port ? site.hostname : undefined;
  const appleTeamId = process.env.IOS_APP_LINK_TEAM_ID?.trim();
  if (appleTeamId && !/^[A-Z0-9]{10}$/.test(appleTeamId))
    throw new Error(
      "IOS_APP_LINK_TEAM_ID must be a 10-character Apple Developer Team ID.",
    );
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON ||
    (existsSync("./google-services.json")
      ? "./google-services.json"
      : undefined);

  return {
    ...config,
    name: config.name ?? "Unlock Paradise",
    slug: config.slug ?? "unlock-paradise-mobile",
    ios: {
      ...config.ios,
      // Xcode Personal Team builds can still run without this capability.
      ...(linkHost && appleTeamId
        ? {
            associatedDomains: [
              ...new Set([
                ...(config.ios?.associatedDomains ?? []),
                `applinks:${linkHost}`,
              ]),
            ],
          }
        : {}),
    },
    android: {
      ...config.android,
      ...(linkHost
        ? {
            intentFilters: [
              ...(config.android?.intentFilters ?? []),
              {
                action: "VIEW",
                autoVerify: true,
                data: [
                  { scheme: "https", host: linkHost, pathPrefix: "/place/" },
                ],
                category: ["BROWSABLE", "DEFAULT"],
              },
            ],
          }
        : {}),
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
    extra: {
      ...config.extra,
      ...(projectId ? { eas: { ...config.extra?.eas, projectId } } : {}),
    },
  };
};
