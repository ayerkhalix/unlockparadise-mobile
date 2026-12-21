const publicBucket = "/storage/v1/object/public/destination-public/";

/** Validate the shared media route's redirect before giving it to the image loader. */
export function protectedImageLocation(
  location: string | null,
  supabaseUrl?: string,
) {
  if (!location || !supabaseUrl || /[\\\u0000-\u001f]/.test(location))
    return null;
  try {
    const url = new URL(location);
    if (
      url.protocol !== "https:" ||
      url.origin !== new URL(supabaseUrl).origin ||
      url.username ||
      url.password ||
      url.hash
    )
      return null;
    if (
      url.pathname.startsWith("/storage/v1/object/sign/destination-private/") &&
      url.searchParams.getAll("token").length === 1 &&
      url.searchParams.get("token")
    )
      return url.href;
    if (url.pathname.startsWith(publicBucket) && !url.search) return url.href;
  } catch {
    // Malformed storage locations are treated as missing photos.
  }
  return null;
}

// A signed-in gallery can mix permanently public files and signed objects.
// Only the exact public bucket on this project's Storage host is disk safe.
export function isPublicDestinationFile(
  location: string,
  supabaseUrl?: string,
) {
  const trusted = protectedImageLocation(location, supabaseUrl);
  return !!trusted && new URL(trusted).pathname.startsWith(publicBucket);
}

// A refreshed signature authorizes the same object. Reuse only its decoded
// in-memory rendition for this account. Never share a key with public files.
export function signedPhotoCacheKey(
  uri: string,
  frameKey: string,
  supabaseUrl?: string,
) {
  const checked = protectedImageLocation(uri, supabaseUrl);
  if (!checked || !new URL(checked).searchParams.has("token")) return undefined;
  return `member:${frameKey}:${checked.split("?")[0]}`;
}

// Signed links last 60 seconds. Count from the start of the request, leaving
// time for the next slide to queue, download and follow any redirects.
export function galleryFreshTime(
  signedAt: number | undefined,
  receivedAt: number,
) {
  if (signedAt === undefined) return 20_000;
  return Math.max(0, 45_000 - Math.max(0, receivedAt - signedAt));
}
