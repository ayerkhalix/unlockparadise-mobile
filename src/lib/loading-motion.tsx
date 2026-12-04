import { createContext, use, type PropsWithChildren } from "react";
import { useAccessibilityPreferences } from "./accessibility-preferences";

const ReducedLoadingMotion = createContext(true);

export function LoadingMotionProvider({ children }: PropsWithChildren) {
  const { reduceMotion } = useAccessibilityPreferences();
  return (
    <ReducedLoadingMotion value={reduceMotion !== false}>
      {children}
    </ReducedLoadingMotion>
  );
}

export function useReducedLoadingMotion() {
  return use(ReducedLoadingMotion);
}
