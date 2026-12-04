import { useSyncExternalStore } from "react";
import Storage from "./settings-storage";
import { createWelcomeStore } from "./welcome-state";

export const welcomeStore = createWelcomeStore(Storage);
const serverSnapshot: ReturnType<typeof welcomeStore.getSnapshot> = {
  ready: false,
  replay: false,
  entryOffered: false,
};
export function useWelcome() {
  return useSyncExternalStore(
    welcomeStore.subscribe,
    welcomeStore.getSnapshot,
    () => serverSnapshot,
  );
}
