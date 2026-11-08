import { classifyLink } from "@/lib/startup/intent";
export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  return classifyLink(path).route;
}
