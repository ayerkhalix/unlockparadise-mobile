const widths = [256, 384, 640, 1080, 1920] as const;

export function photoCrop(source: string) {
  try {
    const url = new URL(source, "https://local.invalid");
    const focal = (key: string) => {
      const value = Number(url.searchParams.get(key) ?? 50);
      return Number.isFinite(value) && value >= 0 && value <= 100 ? value : 50;
    };
    return { source, x: focal("focus_x"), y: focal("focus_y") };
  } catch {
    return { source, x: 50, y: 50 };
  }
}
export function preparedWidth(frameWidth: number, density: number) {
  return widths.find((candidate) => candidate >= frameWidth * density) || 1920;
}
// Cards share a sharp display-sized variant on high-density phones.
export function displayPhotoDensity(density: number, fullDetail: boolean) {
  return fullDetail ? density : Math.min(density, 2.5);
}

export function photoRequestWidth(
  width: number,
  aspectRatio: number,
  sourceAspectRatio: number | undefined,
  fit: "cover" | "contain",
) {
  return fit === "cover" && sourceAspectRatio
    ? Math.max(width, (width / aspectRatio) * sourceAspectRatio)
    : width;
}

export function publicImageUrl(
  source: string,
  origin: string,
  frameWidth: number,
  density: number,
  original = false,
) {
  try {
    const url = new URL(source, origin);
    if (
      url.origin !== origin ||
      url.username ||
      url.password ||
      /[\\\u0000-\u001f]/.test(source)
    )
      return null;
    const result = new URL(url.pathname, origin);
    const version = url.searchParams.get("v");
    const width = preparedWidth(frameWidth, density);
    if (/^\/api\/(media|previews)\/[0-9a-f-]{36}\/$/i.test(url.pathname)) {
      if (
        !original ||
        url.pathname.toLowerCase().startsWith("/api/previews/")
      ) {
        result.searchParams.set("width", String(width));
        result.searchParams.set("resize", "contain");
      }
      if (version !== null) result.searchParams.set("v", version);
      return result.toString();
    }
    if (/^\/original\/.+\.(jpe?g|png|webp|avif)$/i.test(url.pathname)) {
      if (original) {
        if (version !== null) result.searchParams.set("v", version);
        return result.toString();
      }
      // Existing prepared editorial assets through the website image cache.
      return `${origin}/_next/image?url=${encodeURIComponent(url.pathname)}&w=${width}&q=75`;
    }
  } catch {
    /* Only approved public backend paths are image sources. */
  }
  return null;
}
