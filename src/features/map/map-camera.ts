export type MapCamera = {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
};
export type MapViewport = { width: number; height: number };
type MapPadding = { top: number; bottom: number; left: number; right: number };

export const coastBounds = [114, 5, 124, 15.5] as const;

// The 944 x 2048 reference places Coron at 85% across and Balabac at 83% down.
// Fit against the actual map surface, including the overlaid header and bottom tabs.
const portraitCenter: [number, number] = [118.66, 9.93];
const portraitBearing = 10.76;
const referenceWorld = 512 * 2 ** 6.55;
const zeroPadding: MapPadding = { top: 0, bottom: 0, left: 0, right: 0 };

const radians = Math.PI / 180;
const worldY = (latitude: number) =>
  0.5 - Math.asinh(Math.tan(latitude * radians)) / (2 * Math.PI);

export function bearingChange(from: number, to: number) {
  return Math.abs(((((to - from) % 360) + 540) % 360) - 180);
}

export function parseMapCamera(raw?: string | null): MapCamera | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value?.center) || value.center.length !== 2) return null;
    const [lng, lat] = value.center;
    if (
      ![lng, lat, value.zoom, value.bearing, value.pitch].every(
        Number.isFinite,
      ) ||
      Math.abs(lng) > 180 ||
      Math.abs(lat) > 85.05113 ||
      value.zoom < 0 ||
      value.zoom > 24 ||
      value.pitch < 0 ||
      value.pitch > 85
    )
      return null;
    return {
      center: [lng, lat],
      zoom: value.zoom,
      bearing: value.bearing % 360,
      pitch: value.pitch,
    };
  } catch {
    return null;
  }
}

export function overviewCamera(
  view: MapViewport,
  areas?: readonly { coords: [number, number] }[],
): MapCamera {
  const w = Math.max(1, view.width);
  const h = Math.max(1, view.height);
  // Use the same opening camera on a cold start, even before the catalog arrives.
  const world = referenceWorld * Math.min(w / 420, h / 910);
  const camera: MapCamera = {
    center: [...portraitCenter],
    zoom: Math.log2(world / 512),
    pitch: 0,
    bearing: portraitBearing,
  };
  const project = mapProjection(camera, view);
  let fit = 1;
  for (const { coords } of areas ?? []) {
    const [x, y] = project(...coords);
    const padX = Math.min(40, w * 0.1);
    const padY = y < h / 2 ? Math.min(114, h * 0.19) : Math.min(56, h * 0.1);
    if (x !== w / 2) fit = Math.min(fit, (w / 2 - padX) / Math.abs(x - w / 2));
    if (y !== h / 2) fit = Math.min(fit, (h / 2 - padY) / Math.abs(y - h / 2));
  }
  camera.zoom += Math.log2(fit);
  return camera;
}

export function canProjectCoast(camera: MapCamera, view: MapViewport) {
  if (camera.pitch > 0.01 || camera.zoom > 10) return false;
  const [lng, lat] = camera.center;
  const reach =
    (Math.hypot(view.width, view.height) * 180) / (512 * 2 ** camera.zoom);
  const [west, south, east, north] = coastBounds;
  return (
    lng - reach >= west &&
    lng + reach <= east &&
    lat - reach >= south &&
    lat + reach <= north
  );
}

export function mapProjection(
  camera: MapCamera,
  view: MapViewport,
  inset: MapPadding = zeroPadding,
) {
  const world = 512 * 2 ** camera.zoom;
  const longitude = camera.center[0];
  const latitudeY = worldY(camera.center[1]);
  const direction = camera.bearing * radians;
  const cosine = Math.cos(direction);
  const sine = Math.sin(direction);
  const cx = (view.width + inset.left - inset.right) / 2;
  const cy = (view.height + inset.top - inset.bottom) / 2;
  return (lon: number, lat: number) => {
    const x = ((lon - longitude) * world) / 360;
    const y = (worldY(lat) - latitudeY) * world;
    return [cx + x * cosine + y * sine, cy + y * cosine - x * sine] as const;
  };
}
