import { useEffect, useState } from "react";
import { router } from "expo-router";
import { authStorage } from "@/lib/auth/supabase";
import { useAccount } from "@/lib/query/provider";
import {
  accountWelcomeSchema,
  dismissAccountWelcome,
  pendingAccountWelcome,
  reconcileAccountWelcome,
  type AccountWelcomeState,
} from "./account-welcome-state";

export { AccountWelcomeDialog } from "./account-welcome-dialog";

const storageKey = (owner: string) => `upd.account-welcome.v1.${owner}`;

export function useAccountWelcome(ready: boolean, path: string) {
  const { identity, verifiedOwner: owner, premium } = useAccount();
  const [stored, setStored] = useState<{
    owner: string;
    state: AccountWelcomeState;
  }>();
  const registeredAt = identity?.registeredAt;
  useEffect(() => {
    if (!owner) return;
    let active = true;
    const account = owner;
    async function load() {
      const pending = await authStorage
        .getItem(storageKey(account))
        .then((value) =>
          value
            ? accountWelcomeSchema.safeParse(JSON.parse(value)).data
            : undefined,
        )
        .catch(() => undefined);
      if (!active) return;
      const state = reconcileAccountWelcome(
        pending ?? null,
        registeredAt,
        premium,
        Date.now(),
      );
      setStored({ owner: account, state });
      if (state !== pending)
        void authStorage
          .setItem(storageKey(account), JSON.stringify(state))
          .catch(() => {});
    }
    void load();
    return () => {
      active = false;
    };
  }, [owner, premium, registeredAt]);

  const state = stored?.owner === owner ? stored?.state : undefined;
  const kind =
    owner && state ? pendingAccountWelcome(state, premium) : undefined;
  const activationPending = premium && state?.plus === "eligible";

  useEffect(() => {
    if (ready && kind && path !== "/") router.navigate("/");
  }, [kind, path, ready]);

  return {
    blocksPrompts: Boolean(owner && (!state || kind || activationPending)),
    dialog: ready && path === "/" ? kind : undefined,
    dismiss() {
      if (!owner || !state || !kind) return;
      const next = dismissAccountWelcome(state, kind);
      setStored({ owner, state: next });
      void authStorage
        .setItem(storageKey(owner), JSON.stringify(next))
        .catch(() => {});
    },
  };
}
