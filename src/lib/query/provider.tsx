import { useEffect, useState, type PropsWithChildren } from "react";
import { AppState } from "react-native";
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
  onlineManager,
} from "@tanstack/react-query";
import * as Network from "expo-network";
import { fetch } from "expo/fetch";
import { createApiClient, ApiError } from "@/lib/api/client";
import { config } from "@/lib/api/config";
import { getAccessToken, supabase } from "@/lib/auth/supabase";
import { handleSessionCache } from "./session-cache";

export const api = createApiClient({
  baseUrl: config.apiBaseUrl,
  getToken: getAccessToken,
  fetcher: fetch,
});
export function DataProvider({ children }: PropsWithChildren) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60000,
            gcTime: 300000,
            retry: (count, error) =>
              count < 1 && !(error instanceof ApiError && error.status < 500),
          },
          mutations: { retry: false },
        },
      }),
  );
  useEffect(() => {
    const app = AppState.addEventListener("change", (state) => {
      focusManager.setFocused(state === "active");
      if (state === "active") supabase?.auth.startAutoRefresh();
      else supabase?.auth.stopAutoRefresh();
    });
    const network = Network.addNetworkStateListener((state) =>
      onlineManager.setOnline(
        state.isConnected !== false && state.isInternetReachable !== false,
      ),
    );
    void Network.getNetworkStateAsync()
      .then((state) =>
        onlineManager.setOnline(
          state.isConnected !== false && state.isInternetReachable !== false,
        ),
      )
      .catch(() => {});
    const auth = supabase?.auth.onAuthStateChange((event) => {
      handleSessionCache(client, event);
    });
    if (AppState.currentState === "active") supabase?.auth.startAutoRefresh();
    return () => {
      app.remove();
      network.remove();
      auth?.data.subscription.unsubscribe();
      supabase?.auth.stopAutoRefresh();
    };
  }, [client]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
