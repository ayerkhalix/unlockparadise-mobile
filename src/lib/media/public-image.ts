const widths = [256, 384, 640, 1080, 1920] as const;
export function preparedWidth(frameWidth: number, density: number) {
  return widths.find((candidate) => candidate >= frameWidth * density) || 1920;
}
export function publicImageUrl(
  source: string,
  origin: string,
  frameWidth: number,
  density: number,
) {
  const width = preparedWidth(frameWidth, density);
  try {
    const url = new URL(source, origin);
    if (
      url.origin !== origin ||
      url.username ||
      url.password ||
      /[\\\u0000-\u001f]/.test(source)
    )
      return null;
    if (/^\/api\/(media|previews)\/[0-9a-f-]{36}\/$/i.test(url.pathname)) {
      const result = new URL(url.pathname, origin);
      result.searchParams.set("width", String(width));
      result.searchParams.set("resize", "contain");
      if (url.searchParams.has("v"))
        result.searchParams.set("v", url.searchParams.get("v")!);
      return result.toString();
    }
    if (/^\/original\/.+\.(jpe?g|png|webp|avif)$/i.test(url.pathname)) {
      // Existing prepared editorial assets through the website image cache.
      return `${origin}/_next/image?url=${encodeURIComponent(url.pathname)}&w=${width}&q=75`;
    }
  } catch {
    /* Only approved public backend paths are image sources. */
  }
  return null;
}
