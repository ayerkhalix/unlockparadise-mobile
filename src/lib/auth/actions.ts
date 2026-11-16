import { isRunningInExpoGo } from "expo";
import { randomUUID } from "expo-crypto";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { z } from "zod";
import { config } from "@/lib/api/config";
import {
  developmentCallback,
  parseAuthCallback,
  type AuthCallback,
} from "./callback";
import { authStorage, supabase } from "./supabase";

const pendingKey = "upd.oauth.pending";
const pendingSchema = z.object({
  nonce: z.string(),
  flowId: z.string(),
  expiresAt: z.number(),
});
let completion:
  { nonce: string; flowId: string; promise: Promise<boolean> } | undefined;

// Production needs a verified HTTPS return link and configured login services.
export const nativeGoogleEnabled =
  __DEV__ &&
  Platform.OS !== "web" &&
  !isRunningInExpoGo() &&
  process.env.EXPO_PUBLIC_NATIVE_GOOGLE_ENABLED === "true" &&
  Boolean(globalThis.crypto?.subtle && globalThis.crypto?.getRandomValues);

export async function openAccountWebsite(
  path:
    | "/join/"
    | "/forgot-password/"
    | "/login/"
    | "/auth/complete-account/"
    | "/account/",
) {
  await WebBrowser.openBrowserAsync(new URL(path, config.apiBaseUrl).href);
}

export function completeGoogleCallback(callback: AuthCallback | null) {
  if (!nativeGoogleEnabled || !supabase || !callback)
    return Promise.resolve(false);
  if (
    completion?.nonce === callback.nonce &&
    completion.flowId === callback.flowId
  )
    return completion.promise;
  const auth = supabase.auth;
  const promise = (async () => {
    const raw = await authStorage.getItem(pendingKey);
    const pending = pendingSchema.safeParse(raw ? JSON.parse(raw) : null);
    if (
      !pending.success ||
      pending.data.nonce !== callback.nonce ||
      pending.data.flowId !== callback.flowId ||
      pending.data.expiresAt <= Date.now()
    )
      return false;
    await authStorage.removeItem(pendingKey);
    if (!callback.code || (await auth.getSession()).data.session) return false;
    const { data, error } = await auth.exchangeCodeForSession(callback.code, {
      flowId: callback.flowId,
    });
    return !error && Boolean(data.session);
  })().catch(() => false);
  completion = { nonce: callback.nonce, flowId: callback.flowId, promise };
  return promise;
}

export async function signInWithGoogle() {
  if (!nativeGoogleEnabled || !supabase || !config.supabaseUrl)
    return "unavailable";
  const nonce = randomUUID();
  const redirect = `${developmentCallback}?flow=${encodeURIComponent(nonce)}`;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: redirect,
      skipBrowserRedirect: true,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) return "failed";
  const authorize = new URL(data.url);
  const returnTo = new URL(authorize.searchParams.get("redirect_to") || "");
  const flowId = returnTo.searchParams.get("sb_flow_id");
  if (
    authorize.protocol !== "https:" ||
    authorize.origin !== new URL(config.supabaseUrl).origin ||
    authorize.pathname !== "/auth/v1/authorize" ||
    authorize.username ||
    authorize.password ||
    authorize.searchParams.get("code_challenge_method") !== "s256" ||
    !flowId ||
    !/^[a-zA-Z0-9_-]{8,64}$/.test(flowId) ||
    !returnTo.href.startsWith(developmentCallback + "?") ||
    returnTo.searchParams.get("flow") !== nonce
  )
    return "failed";
  await authStorage.setItem(
    pendingKey,
    JSON.stringify({ nonce, flowId, expiresAt: Date.now() + 600000 }),
  );
  const result = await WebBrowser.openAuthSessionAsync(
    authorize.href,
    developmentCallback,
  );
  if (result.type !== "success") {
    await authStorage.removeItem(pendingKey);
    return "cancelled";
  }
  return (await completeGoogleCallback(parseAuthCallback(result.url)))
    ? "signed-in"
    : "failed";
}
