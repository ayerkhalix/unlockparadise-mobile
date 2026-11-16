import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Collection, CollectionOperation } from "@/lib/api/collections";
import { getCollection, setCollectionPlace } from "@/lib/api/collections";
import { ApiError } from "@/lib/api/client";
import { api, useAccount } from "@/lib/query/provider";

export const collectionsKey = (owner: string | undefined) =>
  ["account", owner, "collections"] as const;

export function useCollection(kind: Collection, visible = true) {
  const { verifiedOwner: owner, premium } = useAccount();
  return useQuery({
    queryKey: [...collectionsKey(owner), kind],
    enabled: Boolean(owner && premium && visible),
    queryFn: ({ signal }) => getCollection(api, owner!, kind, signal),
  });
}

const writing = new Set<string>();
export function useCollectionAction() {
  const { verifiedOwner: owner, premium } = useAccount();
  const client = useQueryClient();
  const active = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState("");
  useEffect(() => () => active.current?.abort(), [owner, premium]);

  async function change(id: string, operations: CollectionOperation[]) {
    if (!owner || !premium || active.current) return false;
    const key = owner + ":" + id;
    if (writing.has(key)) return false;
    const controller = new AbortController();
    active.current = controller;
    writing.add(key);
    setBusy(id);
    setError("");
    try {
      for (const op of operations)
        await setCollectionPlace(api, owner, id, op, controller.signal);
      return !controller.signal.aborted;
    } catch (reason) {
      if (!controller.signal.aborted)
        setError(
          reason instanceof ApiError
            ? reason.message
            : "Couldn’t update this place. Try again.",
        );
      return false;
    } finally {
      if (!controller.signal.aborted)
        await client
          .invalidateQueries({ queryKey: collectionsKey(owner) })
          .catch(() => {});
      writing.delete(key);
      active.current = null;
      setBusy(undefined);
      if (controller.signal.aborted) setError("");
    }
  }
  return { change, error, busy };
}
