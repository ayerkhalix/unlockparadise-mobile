import type { ConfigContext, ExpoConfig } from "expo/config";
import { existsSync } from "node:fs";

export default ({ config }: ConfigContext): ExpoConfig => {
  const projectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID || config.extra?.eas?.projectId;
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON ||
    (existsSync("./google-services.json")
      ? "./google-services.json"
      : undefined);

  return {
    ...config,
    name: config.name ?? "Unlock Paradise",
    slug: config.slug ?? "unlock-paradise-mobile",
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
    extra: {
      ...config.extra,
      ...(projectId ? { eas: { ...config.extra?.eas, projectId } } : {}),
    },
  };
};
