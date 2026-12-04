import { createContext, use } from "react";

export const MapSurfaceReady = createContext<() => void>(() => {});
export const useMapSurfaceReady = () => use(MapSurfaceReady);
