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
    if (
      url.pathname.startsWith(
        "/storage/v1/object/public/destination-public/",
      ) &&
      !url.search
    )
      return url.href;
  } catch {
    // Malformed storage locations are treated as missing photos.
  }
  return null;
}
