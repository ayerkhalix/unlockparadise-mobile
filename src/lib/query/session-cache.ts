import type { AuthChangeEvent } from "@supabase/supabase-js";
import type { QueryClient } from "@tanstack/react-query";

/** Account data must use ["account", userId, ...] keys and be gated by that owner. */
export function handleSessionCache(
  client: QueryClient,
  event: AuthChangeEvent,
  previous?: string,
  current?: string,
) {
  if (
    event === "INITIAL_SESSION" ||
    (event !== "SIGNED_OUT" && previous === current)
  )
    return;
  // Keep public observers mounted. Clearing the whole cache can strand a read
  // when Supabase finishes restoring the initial (possibly anonymous) session.
  void client.cancelQueries({ queryKey: ["account"] });
  client.removeQueries({ queryKey: ["account"] });
}
