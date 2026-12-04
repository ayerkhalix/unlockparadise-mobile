import { classifyLink } from "@/lib/startup/intent";
import { stageAuthCallback } from "@/lib/auth/callback";
import { welcomeStore } from "@/lib/startup/welcome-store";
import { welcomePending } from "@/lib/startup/welcome-state";
export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}) {
  const intent = classifyLink(path);
  const auth = stageAuthCallback(path);
  const target = auth ? "/auth-result" : intent.route;
  if (auth || intent.kind !== "map") {
    const { ready, replay, record, entryOffered } = welcomeStore.getSnapshot();
    if (
      !initial &&
      (!ready || replay || entryOffered || welcomePending(record))
    ) {
      // Expo Router drops incoming actions aimed at routes under a guard that
      // is still closing. Dispatch this sanitized route after it has closed.
      welcomeStore.defer(target);
      return null;
    }
    welcomeStore.defer();
  }
  return target;
}
