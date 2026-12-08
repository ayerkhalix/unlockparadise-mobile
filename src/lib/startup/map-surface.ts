import { createContext, use } from "react";

export const MapSurfaceReady = createContext<() => void>(() => {});
export const useMapSurfaceReady = () => use(MapSurfaceReady);

export const WelcomeSurfaceReady = createContext<() => void>(() => {});

export const LaunchInProgress = createContext(false);
