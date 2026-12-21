import { readCultureTitle, type CultureTitle } from "@/lib/culture-title";
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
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
import { Image } from "expo-image";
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
  registeredAt?: string;
  emailOnly: boolean;
  cultureTitle?: CultureTitle;
};

const isOnline = () => onlineManager.isOnline();

function isTemporaryReadFailure(error: unknown) {
  return (
    !(error instanceof ApiError) ||
    error.status === 408 ||
    error.status === 429 ||
    error.status >= 500
  );
}

function useAccountState(identity: Identity | null, restoring: boolean) {
  const owner = identity?.id;
  const online = useSyncExternalStore(
    onlineManager.subscribe,
    isOnline,
    () => true,
  );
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
    refetchInterval: ({ state }) =>
      state.error && isTemporaryReadFailure(state.error)
        ? state.error instanceof ApiError && state.error.status === 429
          ? 30000
          : 5000
        : 30000,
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
  const denied = query.isError && !isTemporaryReadFailure(query.error);
  const confirmed =
    owner && query.data?.data.id === owner ? query.data : undefined;
  // Keep a verified account's current lease during a transport interruption.
  // A server denial still takes effect immediately, and the lease never extends offline.
  const profile =
    !denied && query.dataUpdatedAt !== expiredAt ? confirmed : undefined;
  // The website confirms email/password registration before sign-in and only
  // sends social callback sessions through its separate account completion.
  const setupComplete =
    profile && (profile.data.terms_accepted_at || identity?.emailOnly);
  const verifiedOwner = setupComplete ? owner : undefined;
  // Background validation should not repaint every map, card and gallery.
  const checking = Boolean(owner && !profile && query.isFetching);
  const reconnecting = Boolean(
    owner &&
    !profile &&
    (query.isPaused ||
      !online ||
      (query.isError && isTemporaryReadFailure(query.error))),
  );
  const clearPremiumCache = Boolean(
    denied || (query.isSuccess && confirmed && !confirmed.access.premium),
  );
  const retry = query.refetch;
  const account = useMemo(
    () => ({
      identity,
      restoring,
      profile,
      verifiedOwner,
      premium: Boolean(verifiedOwner && profile?.access.premium),
      clearPremiumCache,
      denied,
      checking,
      reconnecting,
      retry,
    }),
    [
      identity,
      restoring,
      profile,
      verifiedOwner,
      clearPremiumCache,
      denied,
      checking,
      reconnecting,
      retry,
    ],
  );
  return { account, verifiedAt: query.dataUpdatedAt };
}

const VerificationTime = createContext(0);
export function useVerificationTime() {
  return use(VerificationTime);
}
const AccountContext = createContext<
  ReturnType<typeof useAccountState>["account"] | null
>(null);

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
  const { account, verifiedAt } = useAccountState(identity, restoring);
  const owner = identity?.id;
  useEffect(() => {
    // Private images only live in memory. Drop decoded images as soon as
    // the account changes or a verified membership ends.
    if (!owner || !account.verifiedOwner) return;
    return () => {
      if (Platform.OS !== "web") void Image.clearMemoryCache().catch(() => {});
    };
  }, [account.premium, account.verifiedOwner, owner]);
  useEffect(() => {
    if (!owner || !account.clearPremiumCache) return;
    const scope = {
      predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
        queryKey[0] === "account" &&
        queryKey[1] === owner &&
        (queryKey[2] === "premium-place" ||
          queryKey[2] === "premium-discovery" ||
          queryKey[2] === "private-media" ||
          queryKey[2] === "trips" ||
          queryKey[2] === "collections" ||
          (account.denied &&
            ["place", "traveler", "profile-photo"].includes(
              String(queryKey[2]),
            ))),
    };
    void client.cancelQueries(scope);
    client.removeQueries(scope);
  }, [account.clearPremiumCache, account.denied, client, owner]);
  return (
    <AccountContext value={account}>
      <VerificationTime value={verifiedAt}>{children}</VerificationTime>
    </AccountContext>
  );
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
          retry: (count, error) => count < 2 && isTemporaryReadFailure(error),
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
    let networkRevision = 0;
    let offlineTimer: ReturnType<typeof setTimeout> | undefined;
    function syncRefresh() {
      const next =
        AppState.currentState === "active" && onlineManager.isOnline();
      if (disposed || refreshRunning === next) return;
      refreshRunning = next;
      if (next) void supabase?.auth.startAutoRefresh().catch(() => {});
      else void supabase?.auth.stopAutoRefresh().catch(() => {});
    }
    function applyOnline(online: boolean) {
      if (disposed) return;
      onlineManager.setOnline(online);
      syncRefresh();
    }

    function setOnline(state: Network.NetworkState) {
      if (disposed) return;
      clearTimeout(offlineTimer);
      const revision = networkRevision;
      if (state.isConnected === false) {
        // Wait out Wi-Fi to cellular handoffs before pausing active reads.
        offlineTimer = setTimeout(() => {
          if (revision === networkRevision) applyOnline(false);
        }, 1500);
        return;
      }
      if (state.isInternetReachable !== false) {
        applyOnline(true);
        return;
      }
      if (AppState.currentState !== "active") return;
      // A connectivity hint can be stale. Keep requests alive until a
      // foreground health check actually fails on the same connection.
      void fetch(new URL("/api/health/", config.apiBaseUrl).toString(), {
        signal: AbortSignal.timeout(3000),
      })
        .then((response) => {
          if (revision === networkRevision) applyOnline(response.ok);
        })
        .catch(() => {
          if (revision === networkRevision) applyOnline(false);
        });
    }
    function readNetwork() {
      const revision = ++networkRevision;
      void Network.getNetworkStateAsync()
        .then((state) => {
          if (revision === networkRevision) setOnline(state);
        })
        .catch(() => {});
    }
    const app = AppState.addEventListener("change", (state) => {
      focusManager.setFocused(state === "active");
      if (state === "active") readNetwork();
      syncRefresh();
    });
    const network = Network.addNetworkStateListener((state) => {
      networkRevision++;
      setOnline(state);
    });
    const recovery = setInterval(() => {
      if (AppState.currentState === "active" && !onlineManager.isOnline())
        readNetwork();
    }, 5000);
    readNetwork();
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
              registeredAt: user?.created_at,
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
      clearTimeout(offlineTimer);
      clearInterval(recovery);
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
