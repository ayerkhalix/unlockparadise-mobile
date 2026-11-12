import { classifyLink } from "@/lib/startup/intent";
import { stageAuthCallback } from "@/lib/auth/callback";
export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  return stageAuthCallback(path) ? "/auth-result" : classifyLink(path).route;
}
