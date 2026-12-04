export type MapCamera = {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
};
export type MapViewport = { width: number; height: number };
type MapPadding = { top: number; bottom: number; left: number; right: number };

export const mapCameraKey = "upd.map-camera.v1";
export const coastBounds = [114, 5, 124, 15.5] as const;

// The published area bounds frame the same part of the island before
// the catalog is fetched. Live map pins still come from the catalog.
const areaBounds = [118.598878, 9.6139, 119.453714279, 11.180920243] as const;

const radians = Math.PI / 180;
const worldY = (latitude: number) =>
  0.5 - Math.asinh(Math.tan(latitude * radians)) / (2 * Math.PI);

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
  inset: MapPadding,
): MapCamera {
  const [west, south, east, north] = areaBounds;
  return {
    center: [(west + east) / 2, (south + north) / 2],
    zoom: Math.min(
      6.45,
      Math.log2(
        Math.min(
          Math.max(72, view.width - inset.left - inset.right) /
            ((512 * (east - west)) / 360),
          Math.max(72, view.height - inset.top - inset.bottom) /
            (512 * (worldY(south) - worldY(north))),
        ),
      ),
    ),
    pitch: 0,
    bearing: 0,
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
  inset: MapPadding,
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
