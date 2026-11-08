import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { randomUUID } from "expo-crypto";
import { config } from "@/lib/api/config";
import { createSecureStorage } from "./secure-storage";

export const supabase =
  config.supabaseUrl && config.publishableKey
    ? createClient(config.supabaseUrl, config.publishableKey, {
        auth: {
          storage: createSecureStorage(SecureStore, randomUUID),
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          flowType: "pkce",
        },
      })
    : null;

export async function getAccessToken() {
  const result = await supabase?.auth.getSession();
  return result?.data.session?.access_token || null;
}
