import { useCallback } from "react";
import {
  type InfiniteData,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAccount } from "@/lib/query/provider";
import { changePushSettings, getPushInbox, pushInboxKey } from "@/lib/api/push";

export function usePushInbox(visible: boolean) {
  const { verifiedOwner: owner } = useAccount();
  return useInfiniteQuery({
    queryKey: pushInboxKey(owner),
    queryFn: ({ pageParam, signal }) => getPushInbox(owner!, pageParam, signal),
    enabled: Boolean(owner && visible),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next,
    staleTime: 15_000,
    refetchInterval: visible ? 60_000 : false,
    refetchOnReconnect: "always",
    refetchOnWindowFocus: "always",
    retry: false,
  });
}

export function useOpenInboxItem() {
  const client = useQueryClient();
  return useCallback(
    async (owner: string, id: string) => {
      await changePushSettings(owner, { action: "open", delivery_id: id });
      client.setQueryData<
        InfiniteData<Awaited<ReturnType<typeof getPushInbox>>>
      >(pushInboxKey(owner), (current) => {
        if (
          !current?.pages.some((page) =>
            page.notifications.some(
              (item) => item.id === id && !item.opened_at,
            ),
          )
        )
          return current;
        const openedAt = new Date().toISOString();
        return {
          ...current,
          pages: current.pages.map((page) => ({
            ...page,
            unread: Math.max(0, page.unread - 1),
            notifications: page.notifications.map((item) =>
              item.id === id ? { ...item, opened_at: openedAt } : item,
            ),
          })),
        };
      });
      void client.invalidateQueries({ queryKey: pushInboxKey(owner) });
    },
    [client],
  );
}
