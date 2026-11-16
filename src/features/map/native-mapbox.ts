import { isRunningInExpoGo } from "expo";

export const NativeMap = !isRunningInExpoGo()
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require("@rnmapbox/maps")
      .default as typeof import("@rnmapbox/maps").default)
  : null;

const token = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;
export const hasMapToken = Boolean(token?.startsWith("pk."));
if (NativeMap && token?.startsWith("pk.")) NativeMap.setAccessToken(token);
