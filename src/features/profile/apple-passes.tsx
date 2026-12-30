import { useEffect, useState, useRef } from "react";
import { Text, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import type { Purchase } from "expo-iap";
import { Action } from "@/components/action";
import { api } from "@/lib/query/provider";
import { useAppTheme } from "@/theme";

const legacyPasses: Record<string, string> = {
  monthly: "ph.unlockparadise.ios.explorerplus.monthly",
  quarterly: "ph.unlockparadise.ios.explorerplus.quarterly",
  yearly: "ph.unlockparadise.ios.explorerplus.yearly",
};
const subscriptions = Object.fromEntries(
  Object.entries(legacyPasses).map(([plan, id]) => [
    plan,
    id.replace(".explorerplus.", ".explorerplus.auto."),
  ]),
);
const supported = new Set([
  ...Object.values(subscriptions),
  ...Object.values(legacyPasses),
]);
const periods: Record<string, string> = {
  monthly: "month",
  quarterly: "3 months",
  yearly: "year",
};
const receiptSchema = z.object({ expiresAt: z.string().nullable() });
export function ApplePasses({ owner, plan }: { owner: string; plan: string }) {
  const productId = subscriptions[plan];
  const query = useQueryClient();
  const { colors, typography } = useAppTheme();
  const [offer, setOffer] = useState({ id: "", price: "" });
  const price = offer.id === productId ? offer.price : "";
  const [message, setMessage] = useState("");
  const loadingOffer = offer.id !== productId;
  const [busy, setBusy] = useState(false);
  const processing = useRef(new Set<string>());
  const [store, setStore] = useState<typeof import("expo-iap")>();
  useEffect(() => {
    let active = true;
    let remove = () => {};
    async function open() {
      const iap = await import("expo-iap");
      if (!active) return;
      const updated = iap.purchaseUpdatedListener((p) => void deliver(p, true));
      const failed = iap.purchaseErrorListener((e) => {
        if (!active) return;
        setBusy(false);
        setMessage(
          e.code === iap.ErrorCode.UserCancelled
            ? ""
            : "The App Store couldn't complete your purchase.",
        );
      });
      remove = () => {
        updated.remove();
        failed.remove();
      };
      async function deliver(p: Purchase, finish: boolean) {
        if (
          !active ||
          !supported.has(p.productId) ||
          p.purchaseState !== "purchased"
        )
          return false;
        if (
          !("appAccountToken" in p) ||
          p.appAccountToken?.toLowerCase() !== owner.toLowerCase() ||
          !p.purchaseToken
        ) {
          if (finish) {
            setBusy(false);
            setMessage(
              "Sign in with the account used for this purchase to restore it.",
            );
          }
          return false;
        }
        if (processing.current.has(p.id)) return false;
        processing.current.add(p.id);
        try {
          const { expiresAt } = await api.write(
            "POST",
            "/api/v1/payments/apple/",
            receiptSchema,
            { receipt: p.purchaseToken },
            owner,
          );
          if (finish)
            await iap.finishTransaction({ purchase: p, isConsumable: false });
          await query.invalidateQueries({ queryKey: ["account", owner] });
          const valid = !!expiresAt && Date.parse(expiresAt) > Date.now();
          if (active && finish)
            setMessage(
              valid
                ? "Explorer+ unlocked!"
                : "This pass has expired or was refunded.",
            );
          return valid;
        } catch {
          if (active)
            setMessage(
              "Apple verification couldn't finish. Restore purchases to retry.",
            );
          return false;
        } finally {
          processing.current.delete(p.id);
          if (active && finish) setBusy(false);
        }
      }
      if (!(await iap.initConnection())) throw new Error("Store unavailable");
      if (!active) {
        await iap.endConnection().catch(() => {});
        return;
      }
      const detach = remove;
      remove = () => {
        detach();
        void iap.endConnection().catch(() => {});
      };
      restore.current = async () => {
        await iap.syncIOS();
        const current = await iap.getAvailablePurchases({
          onlyIncludeActiveItemsIOS: true,
        });
        const previous = await iap.getAllTransactionsIOS();
        const purchases = [
          ...current.filter((item) =>
            Object.values(subscriptions).includes(item.productId),
          ),
          ...previous.filter((item) =>
            Object.values(legacyPasses).includes(item.productId),
          ),
        ];
        let restored = false;
        for (const item of purchases)
          if (await deliver(item, false)) restored = true;
        if (active)
          setMessage(
            restored
              ? "Explorer+ restored."
              : "No active verified purchases found for this account.",
          );
      };
      setStore(iap);
    }
    void open().catch(() => {
      remove();
      if (active) setMessage("The App Store is unavailable. Try again later.");
    });
    return () => {
      active = false;
      remove();
    };
  }, [owner, query]);
  const restore = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    let live = true;
    if (!store || !productId) return;
    void store
      .fetchProducts({ skus: [productId], type: "subs" })
      .then((items) => {
        if (live)
          setOffer({
            id: productId,
            price: items?.find((x) => x.id === productId)?.displayPrice ?? "",
          });
      })
      .catch(() => {
        if (live) setOffer({ id: productId, price: "" });
      });
    return () => {
      live = false;
    };
  }, [store, productId]);
  async function purchase() {
    if (!store || busy || !price) return;
    setBusy(true);
    setMessage("");
    try {
      await store.requestPurchase({
        type: "subs",
        request: { apple: { sku: productId, appAccountToken: owner } },
      });
    } catch {
      setBusy(false);
      setMessage("Purchase did not complete.");
    }
  }
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ ...typography.caption, color: colors.muted }}>
        Explorer+ renews automatically every {periods[plan]}
        {price ? " at " + price : ""} until cancelled. Manage or cancel in your
        Apple Account settings.
      </Text>
      <Action
        label={
          price
            ? "Subscribe for " + price + " / " + periods[plan]
            : loadingOffer && !message
              ? "Checking App Store price…"
              : "App Store price unavailable"
        }
        disabled={busy || !price}
        onPress={() => void purchase()}
      />
      <Action
        variant="quiet"
        label="Restore purchases"
        disabled={busy || !store}
        onPress={() => {
          setBusy(true);
          setMessage("");
          void restore
            .current()
            .catch(() => setMessage("Restore couldn't finish. Try again."))
            .finally(() => setBusy(false));
        }}
      />
      <Action
        variant="quiet"
        label="Manage Apple subscriptions"
        disabled={busy || !store}
        onPress={() => {
          if (!store || busy) return;
          setBusy(true);
          void store
            .showManageSubscriptionsIOS()
            .catch(() =>
              setMessage("Open Subscriptions in your Apple Account settings."),
            )
            .finally(() => setBusy(false));
        }}
      />
      {message && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ ...typography.caption, color: colors.text }}
        >
          {message}
        </Text>
      )}
    </View>
  );
}
