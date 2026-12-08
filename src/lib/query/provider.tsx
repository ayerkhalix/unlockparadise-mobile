import { readCultureTitle, type CultureTitle } from "@/lib/culture-title";
import {
  createContext,
  use,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { AppState, Platform } from "react-native";
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
  onlineManager,
  useQuery,
} from "@tanstack/react-query";
import * as Network from "expo-network";
import { fetch } from "expo/fetch";
import { createApiClient, ApiError } from "@/lib/api/client";
import { config } from "@/lib/api/config";
import {
  clearAccessRecovery,
  getAccessToken,
  recoverAccessToken,
  supabase,
} from "@/lib/auth/supabase";
import { accountSchema } from "@/lib/api/account";
import { handleSessionCache } from "./session-cache";
import { mapCatalogQueryKey, type CachedMapCatalog } from "./map-catalog-cache";

export const api = createApiClient({
  baseUrl:
    __DEV__ &&
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1"].includes(window.location.hostname)
      ? window.location.origin
      : config.apiBaseUrl,
  getToken: getAccessToken,
  recoverToken: recoverAccessToken,
  fetcher: fetch,
});

type Identity = {
  id: string;
  email?: string;
  emailOnly: boolean;
  cultureTitle?: CultureTitle;
};

function useAccountState(identity: Identity | null, restoring: boolean) {
  const owner = identity?.id;
  const network = Network.useNetworkState();
  const query = useQuery({
    queryKey: ["account", owner, "identity"],
    enabled: Boolean(owner),
    queryFn: async ({ signal }) => {
      const profile = await api.get("/api/v1/me/", accountSchema, {
        auth: "required",
        owner,
        signal,
      });
      if (profile.data.id !== owner)
        throw new ApiError(403, "Account could not be verified.");
      return profile;
    },
    staleTime: 0,
    refetchInterval: 30000,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
  const [expiredAt, setExpiredAt] = useState(0);
  useEffect(() => {
    if (!query.dataUpdatedAt) return;
    const timer = setTimeout(
      () => setExpiredAt(query.dataUpdatedAt),
      Math.max(0, query.dataUpdatedAt + 60000 - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [query.dataUpdatedAt]);
  const profile =
    owner &&
    query.data?.data.id === owner &&
    !query.isError &&
    !query.isPaused &&
    query.dataUpdatedAt !== expiredAt &&
    network.isConnected !== false &&
    network.isInternetReachable !== false
      ? query.data
      : undefined;
  // The website confirms email/password registration before sign-in and only
  // sends social callback sessions through its separate account completion.
  const setupComplete =
    profile && (profile.data.terms_accepted_at || identity?.emailOnly);
  const verifiedOwner = setupComplete ? owner : undefined;
  return {
    identity,
    restoring,
    profile,
    verifiedAt: query.dataUpdatedAt,
    verifiedOwner,
    premium: Boolean(verifiedOwner && profile?.access.premium),
    checking: query.isFetching,
    reconnecting: Boolean(
      owner &&
      (query.isPaused ||
        network.isConnected === false ||
        network.isInternetReachable === false ||
        (query.isError &&
          (!(query.error instanceof ApiError) || query.error.status >= 500))),
    ),
    retry: query.refetch,
  };
}

const AccountContext = createContext<ReturnType<typeof useAccountState> | null>(
  null,
);

export function useAccount() {
  const state = use(AccountContext);
  if (!state) throw new Error("Account provider is required.");
  return state;
}

function AccountProvider({
  children,
  identity,
  restoring,
  client,
}: PropsWithChildren<{
  identity: Identity | null;
  restoring: boolean;
  client: QueryClient;
}>) {
  const account = useAccountState(identity, restoring);
  const owner = identity?.id;
  useEffect(() => {
    if (!owner || account.premium) return;
    const scope = {
      predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
        queryKey[0] === "account" &&
        queryKey[1] === owner &&
        (queryKey[2] === "premium-place" ||
          queryKey[2] === "premium-discovery" ||
          queryKey[2] === "private-media" ||
          queryKey[2] === "trips" ||
          queryKey[2] === "collections" ||
          (!account.verifiedOwner &&
            ["place", "traveler", "profile-photo"].includes(
              String(queryKey[2]),
            ))),
    };
    void client.cancelQueries(scope);
    client.removeQueries(scope);
  }, [account.premium, account.verifiedOwner, client, owner]);
  return <AccountContext value={account}>{children}</AccountContext>;
}

export function DataProvider({
  children,
  mapCatalog,
}: PropsWithChildren<{ mapCatalog?: CachedMapCatalog }>) {
  const [identity, setIdentity] = useState<Identity | null>();
  const [client] = useState(() => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 60000,
          gcTime: 300000,
          retry: (count, error) =>
            count < 1 && !(error instanceof ApiError && error.status < 500),
        },
        mutations: { retry: false },
      },
    });
    if (mapCatalog)
      queryClient.setQueryData(mapCatalogQueryKey, mapCatalog.catalog, {
        updatedAt: mapCatalog.updatedAt,
      });
    return queryClient;
  });
  useEffect(() => {
    let refreshRunning: boolean | undefined;
    let disposed = false;
    function syncRefresh() {
      const next =
        AppState.currentState === "active" && onlineManager.isOnline();
      if (disposed || refreshRunning === next) return;
      refreshRunning = next;
      if (next) void supabase?.auth.startAutoRefresh();
      else void supabase?.auth.stopAutoRefresh();
    }
    function setOnline(state: Network.NetworkState) {
      if (disposed) return;
      onlineManager.setOnline(
        state.isConnected !== false && state.isInternetReachable !== false,
      );
      syncRefresh();
    }
    const app = AppState.addEventListener("change", (state) => {
      focusManager.setFocused(state === "active");
      syncRefresh();
    });
    const network = Network.addNetworkStateListener(setOnline);
    void Network.getNetworkStateAsync()
      .then(setOnline)
      .catch(() => {});
    let previous: string | undefined;
    const auth = supabase?.auth.onAuthStateChange((event, session) => {
      const user = session?.user;
      const current = user && !user.is_anonymous ? user.id : undefined;
      handleSessionCache(client, event, previous, current);
      if (previous !== current || event === "SIGNED_OUT") clearAccessRecovery();
      previous = current;
      setIdentity(
        current
          ? {
              id: current,
              email: user?.email,
              cultureTitle: readCultureTitle(user?.user_metadata.culture_title),
              emailOnly:
                user?.app_metadata.provider === "email" &&
                Boolean(user.identities?.length) &&
                user.identities?.every((item) => item.provider === "email") ===
                  true,
            }
          : null,
      );
    });
    syncRefresh();
    return () => {
      disposed = true;
      app.remove();
      network.remove();
      auth?.data.subscription.unsubscribe();
      supabase?.auth.stopAutoRefresh();
    };
  }, [client]);
  return (
    <QueryClientProvider client={client}>
      <AccountProvider
        identity={identity ?? null}
        restoring={Boolean(supabase) && identity === undefined}
        client={client}
      >
        {children}
      </AccountProvider>
    </QueryClientProvider>
  );
}
