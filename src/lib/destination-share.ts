import { z } from "zod";

export function destinationSharePayload(
  origin: string,
  id: string,
  platform: string,
) {
  // Stable identifiers keep shared links valid even when titles or access change.
  // Let the destination's public metadata supply all text in the preview.
  const url = new URL(`/place/${z.uuid().parse(id)}/`, origin);
  if (url.protocol !== "https:")
    throw new Error("Sharing requires an HTTPS site.");
  return platform === "ios" ? { url: url.href } : { message: url.href };
}
