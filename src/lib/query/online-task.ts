import { useEffect, useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { focusManager, onlineManager } from "@tanstack/react-query";

const canPrepare = () => onlineManager.isOnline() && focusManager.isFocused();
const inactive = () => false;

function subscribe(listener: () => void) {
  const unsubscribeOnline = onlineManager.subscribe(listener);
  const unsubscribeFocus = focusManager.subscribe(listener);
  return () => {
    unsubscribeOnline();
    unsubscribeFocus();
  };
}

export function useOnlineTask(
  enabled: boolean,
  prepare: (active: () => boolean) => Promise<unknown>,
) {
  const onlineAndFocused = useSyncExternalStore(
    subscribe,
    canPrepare,
    inactive,
  );
  useEffect(() => {
    if (Platform.OS === "web" || !enabled || !onlineAndFocused) return;
    let cancelled = false;
    const active = () => !cancelled && canPrepare();
    const idle = requestIdleCallback(
      () => {
        if (active()) void prepare(active).catch(() => {});
      },
      { timeout: 750 },
    );
    return () => {
      cancelled = true;
      cancelIdleCallback(idle);
    };
  }, [enabled, onlineAndFocused, prepare]);
}
