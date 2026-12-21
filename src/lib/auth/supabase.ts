import "react-native-url-polyfill/auto";
import { createClient, isAuthRetryableFetchError } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { randomUUID } from "expo-crypto";
import { fetch } from "expo/fetch";
import { Platform } from "react-native";
import { config } from "@/lib/api/config";
import { ApiError } from "@/lib/api/client";
import { createSecureStorage } from "./secure-storage";

export const authStorage = createSecureStorage(SecureStore, randomUUID);
const sessionKey = config.supabaseUrl
  ? `sb-${new URL(config.supabaseUrl).hostname.split(".")[0]}-auth-token`
  : "";
let persistent = true;
let memorySession: string | null = null;

const sessionStorage = {
  async getItem(key: string) {
    return key === sessionKey && !persistent
      ? memorySession
      : authStorage.getItem(key);
  },
  async setItem(key: string, value: string) {
    if (key === sessionKey && !persistent) memorySession = value;
    else await authStorage.setItem(key, value);
  },
  async removeItem(key: string) {
    if (key === sessionKey) memorySession = null;
    await authStorage.removeItem(key);
  },
};

export async function setSessionPersistence(remember: boolean) {
  if (!remember && persistent && sessionKey)
    await authStorage.removeItem(sessionKey);
  if (remember) memorySession = null;
  persistent = remember;
}

const authFetch: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  const abort = () => controller.abort();
  init?.signal?.addEventListener("abort", abort, { once: true });
  if (init?.signal?.aborted) abort();
  const timer = setTimeout(abort, 12000);
  try {
    return await fetch(input, {
      ...init,
      redirect: "error",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
    init?.signal?.removeEventListener("abort", abort);
  }
};

export const supabase =
  Platform.OS !== "web" && config.supabaseUrl && config.publishableKey
    ? createClient(config.supabaseUrl, config.publishableKey, {
        global: { fetch: authFetch },
        auth: {
          storageKey: sessionKey,
          storage: sessionStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          flowType: "pkce",
          experimental: { appendPkceFlowIdToRedirects: true },
        },
      })
    : null;

const readSession = async () => supabase?.auth.getSession();
let inFlightRead: ReturnType<typeof readSession> | undefined;

export async function getAccessToken(owner?: string) {
  // Cards mounted in one render share one SecureStore read. Do not hold a
  // token beyond the pending SDK call or across an account transition.
  const pending = (inFlightRead ??= readSession());
  const result = await pending.finally(() => {
    if (pending === inFlightRead) inFlightRead = undefined;
  });
  if (isAuthRetryableFetchError(result?.error))
    throw new ApiError(503, "Reconnecting to your account…");
  const session = result?.data.session;
  return session && (!owner || owner === session.user.id)
    ? session.access_token
    : null;
}

let recovery:
  | { owner: string; rejected: string; result: Promise<string | null> }
  | undefined;

export async function recoverAccessToken(owner: string, rejected: string) {
  if (recovery?.owner === owner && recovery.rejected === rejected)
    return recovery.result;
  const current = await getAccessToken(owner);
  if (recovery?.owner === owner && recovery.rejected === rejected)
    return recovery.result;
  if (!current || current !== rejected) return current;
  const result = (async () => {
    const refresh = await supabase?.auth.refreshSession();
    if (isAuthRetryableFetchError(refresh?.error))
      throw new ApiError(503, "Reconnecting to your account…");
    return refresh?.data.session?.user.id === owner
      ? refresh.data.session.access_token
      : null;
  })();
  recovery = { owner, rejected, result };
  // Permit a later retry after a network failure, while sharing the current
  // attempt across all readers that were rejected with the same token.
  const allowRetry = () => {
    setTimeout(() => {
      if (recovery?.result === result) recovery = undefined;
    }, 5000);
  };
  void result.then((token) => {
    if (!token) allowRetry();
  }, allowRetry);
  return result;
}

export function clearAccessRecovery() {
  recovery = undefined;
  inFlightRead = undefined;
}
