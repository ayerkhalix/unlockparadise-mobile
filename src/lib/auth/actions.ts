import { isRunningInExpoGo } from "expo";
import { randomUUID } from "expo-crypto";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { z } from "zod";
import { config } from "@/lib/api/config";
import {
  googleCallbackUrl,
  parseAuthCallback,
  type AuthCallback,
} from "./callback";
import { authStorage, setSessionPersistence, supabase } from "./supabase";
import { preparePkceCrypto } from "./pkce-crypto";
import {
  disconnectDevicePush,
  pushAvailable,
} from "@/features/notifications/device-push";

const pendingKey = "upd.oauth.pending";
const pendingSchema = z.object({
  nonce: z.string(),
  flowId: z.string(),
  expiresAt: z.number(),
  remember: z.boolean(),
});
let completion:
  { nonce: string; flowId: string; promise: Promise<boolean> } | undefined;

// A standalone app or development client registers the app's return scheme.
export const nativeGoogleEnabled =
  Platform.OS !== "web" &&
  !isRunningInExpoGo() &&
  process.env.EXPO_PUBLIC_NATIVE_GOOGLE_ENABLED !== "false" &&
  Boolean(supabase);

export async function openAccountWebsite(
  path: "/join/" | "/forgot-password/" | "/login/" | "/account/",
) {
  await WebBrowser.openBrowserAsync(new URL(path, config.apiBaseUrl).href);
}

export async function signOutCurrentDevice() {
  if (!supabase) return "Sign-out is unavailable in this build.";
  try {
    if (pushAvailable) {
      const owner = (await supabase.auth.getSession()).data.session?.user.id;
      if (owner) await disconnectDevicePush(owner).catch(() => {});
    }
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error)
      return "Sign-out couldn’t finish. Check your connection and try again.";
  } catch {
    return "Sign-out couldn’t finish. Try again.";
  }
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
    await setSessionPersistence(pending.data.remember);
    const { data, error } = await auth.exchangeCodeForSession(callback.code, {
      flowId: callback.flowId,
    });
    return !error && Boolean(data.session);
  })().catch(() => false);
  completion = { nonce: callback.nonce, flowId: callback.flowId, promise };
  return promise;
}

export async function signInWithApple(remember: boolean) {
  if (Platform.OS !== "ios" || !supabase)
    throw new Error("Apple sign-in unavailable");
  const apple = await import("expo-apple-authentication");
  const crypto = await import("expo-crypto");
  const nonce = crypto.randomUUID();
  const credential = await apple.signInAsync({
    nonce: await crypto.digestStringAsync(
      crypto.CryptoDigestAlgorithm.SHA256,
      nonce,
    ),
    requestedScopes: [
      apple.AppleAuthenticationScope.EMAIL,
      apple.AppleAuthenticationScope.FULL_NAME,
    ],
  });
  if (!credential.identityToken)
    throw new Error("Missing Apple identity token");
  await setSessionPersistence(remember);
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: "apple",
    token: credential.identityToken,
    nonce,
  });
  if (error || !data.session) throw new Error("Apple sign-in unavailable");
}

export async function signInWithGoogle(remember: boolean) {
  if (
    !nativeGoogleEnabled ||
    !supabase ||
    !config.supabaseUrl ||
    !preparePkceCrypto()
  )
    return "unavailable";
  const nonce = randomUUID();
  const redirect = `${googleCallbackUrl}?flow=${encodeURIComponent(nonce)}`;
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
    authorize.searchParams.get("provider") !== "google" ||
    !authorize.searchParams.get("code_challenge") ||
    authorize.searchParams.get("code_challenge_method") !== "s256" ||
    !flowId ||
    !/^[a-zA-Z0-9_-]{8,64}$/.test(flowId) ||
    !returnTo.href.startsWith(googleCallbackUrl + "?") ||
    returnTo.searchParams.get("flow") !== nonce
  )
    return "failed";
  await authStorage.setItem(
    pendingKey,
    JSON.stringify({ nonce, flowId, expiresAt: Date.now() + 600000, remember }),
  );
  try {
    const result = await WebBrowser.openAuthSessionAsync(
      authorize.href,
      googleCallbackUrl,
    );
    if (result.type !== "success") return "cancelled";
    return (await completeGoogleCallback(parseAuthCallback(result.url)))
      ? "signed-in"
      : "failed";
  } finally {
    await authStorage.removeItem(pendingKey);
  }
}
