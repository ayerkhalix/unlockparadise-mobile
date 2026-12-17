export type MapCamera = {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
};
export type MapViewport = { width: number; height: number };
type MapPadding = { top: number; bottom: number; left: number; right: number };

export const coastBounds = [114, 5, 124, 15.5] as const;

// Preserve the original Palawan composition for the central area catalog.
const openingViewport = { width: 440, height: 832.134 };
const openingZoom = 6.7241;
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
  const scale = Math.min(
    1,
    Math.max(1, view.width) / openingViewport.width,
    Math.max(1, view.height) / openingViewport.height,
  );
  // Leave room for the header over Busuanga and the attribution below Balabac.
  // Use the full island view while the catalog is still loading.
  if (
    areas &&
    (!areas.length ||
      areas.some(
        ({ coords: [x, y] }) =>
          x < 117.75 || x > 119.65 || y < 8.35 || y > 11.5,
      ))
  ) {
    const camera: MapCamera = {
      center: [118.64, 10.21],
      zoom: 6.52 + Math.log2(scale),
      pitch: 0,
      bearing: 14.5,
    };
    const project = mapProjection(camera, view);
    let fit = 1;
    for (const { coords } of areas) {
      const [x, y] = project(...coords);
      const paddingX = Math.min(40, view.width * 0.12);
      const paddingY =
        y < view.height / 2
          ? Math.min(126, view.height * 0.19)
          : Math.min(59, view.height * 0.1);
      fit = Math.min(
        fit,
        (view.width / 2 - paddingX) / Math.abs(x - view.width / 2),
        (view.height / 2 - paddingY) / Math.abs(y - view.height / 2),
      );
    }
    camera.zoom += Math.log2(fit);
    return camera;
  }
  return {
    center: [118.6541, 10.1451],
    zoom: openingZoom + Math.log2(scale),
    pitch: 0,
    bearing: 9.36,
  };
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
