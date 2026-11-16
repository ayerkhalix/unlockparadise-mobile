import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { randomUUID } from "expo-crypto";
import { fetch } from "expo/fetch";
import { Platform } from "react-native";
import { config } from "@/lib/api/config";
import { createSecureStorage } from "./secure-storage";

export const authStorage = createSecureStorage(SecureStore, randomUUID);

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
          storage: authStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          flowType: "pkce",
          experimental: { appendPkceFlowIdToRedirects: true },
        },
      })
    : null;

export async function getAccessToken(owner?: string) {
  const result = await supabase?.auth.getSession();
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
    return refresh?.data.session?.user.id === owner
      ? refresh.data.session.access_token
      : null;
  })().catch(() => null);
  recovery = { owner, rejected, result };
  // Permit a later retry after a network failure, while sharing the current
  // attempt across all readers that were rejected with the same token.
  void result.then((token) => {
    if (!token)
      setTimeout(() => {
        if (recovery?.result === result) recovery = undefined;
      }, 5000);
  });
  return result;
}

export function clearAccessRecovery() {
  recovery = undefined;
}
