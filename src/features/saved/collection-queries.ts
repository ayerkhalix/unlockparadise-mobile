import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  applyBucketlistRemovals,
  getCollection,
  setCollectionPlace,
  type Collection,
  type CollectionOperation,
  type CollectionResponse,
} from "@/lib/api/collections";
import { ApiError } from "@/lib/api/client";
import { api, useAccount } from "@/lib/query/provider";
import { useIsFocused } from "expo-router";
import { useBucketlistFlight } from "./bucketlist-flight";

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
type CollectionChange = { id: string; operations: CollectionOperation[] };

export function useCollectionAction() {
  const { verifiedOwner: owner, premium } = useAccount();
  const client = useQueryClient();
  const active = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState("");
  const { play } = useBucketlistFlight();
  const focused = useIsFocused();
  const visible = useRef(focused);
  useEffect(() => {
    visible.current = focused;
  }, [focused]);
  useEffect(() => () => active.current?.abort(), [owner, premium]);

  async function changeMany(
    changes: readonly CollectionChange[],
    origin?: { pageX: number; pageY: number },
  ) {
    const completed = new Set<string>();
    if (!owner || !premium || active.current || changes.length === 0)
      return completed;
    const lock = (id: string) => `${owner}:${id}`;
    const queued = changes.filter(({ id }) => !writing.has(lock(id)));
    if (!queued.length) {
      setError("These places are already being updated. Try again.");
      return completed;
    }
    const controller = new AbortController();
    active.current = controller;
    queued.forEach(({ id }) => writing.add(lock(id)));
    setBusy(queued[0].id);
    setError("");
    const key = collectionsKey(owner);
    const removed = new Set<string>();
    let failure: string | undefined;
    try {
      for (let offset = 0; offset < queued.length; offset += 4) {
        if (controller.signal.aborted) break;
        await Promise.all(
          queued.slice(offset, offset + 4).map(async ({ id, operations }) => {
            try {
              for (const op of operations) {
                const { data } = await setCollectionPlace(
                  api,
                  owner,
                  id,
                  op,
                  controller.signal,
                );
                if (op === "unsave") {
                  if (data.saved) throw new Error("Place is still saved.");
                  removed.add(id);
                }
              }
              completed.add(id);
            } catch (reason) {
              failure ??=
                reason instanceof ApiError
                  ? reason.message
                  : "Couldn’t update this place. Try again.";
            }
          }),
        );
      }
      if (controller.signal.aborted) return new Set<string>();
      if (removed.size) {
        for (const kind of ["bucketlist", "portfolio"] as const)
          client.setQueryData<CollectionResponse>(
            [...key, kind],
            (current) =>
              current && {
                data: applyBucketlistRemovals(current.data, kind, removed),
              },
          );
      }
      if (completed.size < changes.length) {
        const remaining = changes.length - completed.size;
        setError(
          changes.length === 1
            ? (failure ?? "This place is already being updated. Try again.")
            : `Couldn’t update ${remaining} ${remaining === 1 ? "place" : "places"}. Try again.`,
        );
      }
      if (
        origin &&
        visible.current &&
        completed.has(queued[0].id) &&
        queued[0].operations.includes("save")
      )
        play({ x: origin.pageX, y: origin.pageY });
      return completed;
    } finally {
      if (!controller.signal.aborted) {
        const onlyRemovals = queued.every(
          ({ id, operations }) => removed.has(id) && operations.length === 1,
        );
        const refresh = client
          .invalidateQueries({
            queryKey: onlyRemovals ? [...key, "bucketlist"] : key,
          })
          .catch(() => {});
        if (!onlyRemovals) await refresh;
      }
      queued.forEach(({ id }) => writing.delete(lock(id)));
      active.current = null;
      setBusy(undefined);
      if (controller.signal.aborted) setError("");
    }
  }

  async function change(
    id: string,
    operations: CollectionOperation[],
    origin?: { pageX: number; pageY: number },
  ) {
    return (await changeMany([{ id, operations }], origin)).has(id);
  }

  return { change, changeMany, error, busy };
}
