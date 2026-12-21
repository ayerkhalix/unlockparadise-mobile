import { z } from "zod";

export const accountWelcomeSchema = z.object({
  explorerPending: z.boolean(),
  plus: z.enum(["eligible", "pending", "seen"]),
});

export type AccountWelcomeState = z.infer<typeof accountWelcomeSchema>;
export type AccountWelcomeKind = "explorer" | "plus";

export function reconcileAccountWelcome(
  previous: AccountWelcomeState | null,
  registeredAt: string | undefined,
  premium: boolean,
  now: number,
): AccountWelcomeState {
  if (previous) {
    if (premium && previous.plus === "eligible")
      return { explorerPending: false, plus: "pending" };
    return previous;
  }

  const registered = Date.parse(registeredAt ?? "");
  const newAccount =
    registered <= now + 120_000 && registered >= now - 24 * 60 * 60 * 1000;
  return {
    explorerPending: newAccount && !premium,
    plus: premium ? (newAccount ? "pending" : "seen") : "eligible",
  };
}

export function pendingAccountWelcome(
  state: AccountWelcomeState,
  premium: boolean,
): AccountWelcomeKind | undefined {
  if (premium && state.plus === "pending") return "plus";
  if (!premium && state.explorerPending) return "explorer";
}

export function dismissAccountWelcome(
  state: AccountWelcomeState,
  kind: AccountWelcomeKind,
): AccountWelcomeState {
  return {
    explorerPending: false,
    plus: kind === "plus" ? "seen" : state.plus,
  };
}
