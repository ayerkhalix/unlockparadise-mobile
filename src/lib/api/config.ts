export type PublicConfig = {
  apiBaseUrl: string;
  supabaseUrl?: string;
  publishableKey?: string;
};

export function validateApiOrigin(value: string) {
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1", "10.0.2.2"].includes(url.hostname);
  if (
    (url.protocol !== "https:" && !(url.protocol === "http:" && local)) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  ) {
    throw new Error(
      "Use an HTTPS backend origin, or a local development origin.",
    );
  }
  return url.origin;
}

export const config: PublicConfig = {
  apiBaseUrl: validateApiOrigin(
    process.env.EXPO_PUBLIC_API_BASE_URL ||
      "https://unlockparadise-staging.vercel.app",
  ),
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  publishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
};
