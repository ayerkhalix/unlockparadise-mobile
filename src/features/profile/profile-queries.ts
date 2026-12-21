import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { z } from "zod";
import { updateDisplayName } from "@/lib/api/account";
import { ApiError } from "@/lib/api/client";
import { getTraveler } from "@/lib/api/traveler";
import { supabase } from "@/lib/auth/supabase";
import { api, useAccount } from "@/lib/query/provider";

export const travelerKey = (owner: string | undefined) =>
  ["account", owner, "traveler"] as const;
const mediaKey = (owner: string | undefined) =>
  ["account", owner, "profile-photo"] as const;
const media = z.object({
  user_id: z.uuid(),
  media_id: z.uuid().nullable(),
  pending_media_id: z.uuid().nullable(),
});

export function useTraveler(enabled = true) {
  const { verifiedOwner: owner } = useAccount();
  return useQuery({
    queryKey: travelerKey(owner),
    enabled: !!owner && enabled,
    queryFn: ({ signal }) => getTraveler(api, owner!, signal),
  });
}

export function useTravelerDiscoveryPrompt(ready: boolean) {
  const { identity, verifiedOwner } = useAccount();
  const traveler = useTraveler(ready);
  const owner = identity?.id;
  const [prompt, setPrompt] = useState({ owner, shown: false });
  if (prompt.owner !== owner) setPrompt({ owner, shown: false });
  const prompted = prompt.owner === owner && prompt.shown;
  const shouldOpen =
    ready &&
    owner &&
    owner === verifiedOwner &&
    traveler.isSuccess &&
    !traveler.isFetching &&
    !traveler.isPaused &&
    traveler.data?.status === "pending";

  useEffect(() => {
    if (!shouldOpen || prompted) return;
    const frame = requestAnimationFrame(() => {
      setPrompt({ owner, shown: true });
      router.push("/traveler-discovery");
    });
    return () => cancelAnimationFrame(frame);
  }, [owner, prompted, shouldOpen]);

  return Boolean(
    ready &&
    verifiedOwner &&
    !prompted &&
    !traveler.isPaused &&
    (traveler.isPending || traveler.isFetching || shouldOpen),
  );
}

export function useProfilePhoto(enabled = true) {
  const { verifiedOwner: owner } = useAccount();
  return useQuery({
    queryKey: mediaKey(owner),
    enabled: !!owner && !!supabase && enabled,
    queryFn: async ({ signal }) => {
      // The audited owner-scoped SELECT supplies the approved media ID.
      // The established public avatar endpoint serves the image itself.
      const query = await supabase!
        .from("profile_media")
        .select("user_id,media_id,pending_media_id")
        .eq("user_id", owner!)
        .abortSignal(signal)
        .maybeSingle();
      if (query.error) throw new Error("Couldn’t check your profile photo.");
      const result = media.nullable().parse(query.data);
      if (result && result.user_id !== owner)
        throw new Error("Account could not be verified.");
      return result;
    },
  });
}

const uploaded = z.object({ message: z.string() });
export function useProfileWrite() {
  const { verifiedOwner: owner } = useAccount();
  const client = useQueryClient();
  const active = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const identityKey = ["account", owner, "identity"] as const;
  useEffect(() => () => active.current?.abort(), [owner]);

  async function update<T>(
    action: (owner: string, signal: AbortSignal) => Promise<T>,
    key: readonly unknown[],
  ) {
    if (!owner || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setError("");
    setBusy(true);
    try {
      const result = await action(owner, controller.signal);
      if (!controller.signal.aborted)
        await client.invalidateQueries({ queryKey: key, exact: true });
      return controller.signal.aborted ? undefined : result;
    } catch (reason) {
      if (!controller.signal.aborted)
        setError(
          reason instanceof ApiError
            ? reason.message
            : "Your changes couldn’t be saved. Try again.",
        );
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return {
    busy,
    error,
    save: ({ display_name }: { display_name: string }) =>
      update(
        (id, signal) => updateDisplayName(api, id, display_name, signal),
        identityKey,
      ),
    upload: (body: FormData) =>
      update(
        (id, signal) => api.uploadProfilePhoto(body, uploaded, id, signal),
        mediaKey(owner),
      ),
  };
}
