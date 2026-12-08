import {
  createContext,
  use,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import { focusManager } from "@tanstack/react-query";
import { useAccessibilityPreferences } from "./accessibility-preferences";

const ReducedLoadingMotion = createContext(true);
const isForeground = () => focusManager.isFocused();
const serverForeground = () => true;

export function LoadingMotionProvider({ children }: PropsWithChildren) {
  const { reduceMotion } = useAccessibilityPreferences();
  const foreground = useSyncExternalStore(
    focusManager.subscribe,
    isForeground,
    serverForeground,
  );
  return (
    <ReducedLoadingMotion value={reduceMotion !== false || !foreground}>
      {children}
    </ReducedLoadingMotion>
  );
}

export function useReducedLoadingMotion() {
  return use(ReducedLoadingMotion);
}
