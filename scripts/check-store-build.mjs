const staging = "https://unlockparadise-staging.vercel.app";

function secureOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !["localhost", "127.0.0.1", "10.0.2.2"].includes(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname === "/"
      ? url.origin
      : undefined;
  } catch {
    return undefined;
  }
}

function isPublicSupabaseKey(value) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(value)) return true;
  const jwt = value.split(".");
  if (jwt.length !== 3 || !jwt.every((part) => /^[A-Za-z0-9_-]+$/.test(part)))
    return false;
  try {
    return (
      JSON.parse(Buffer.from(jwt[1], "base64url").toString()).role === "anon"
    );
  } catch {
    return false;
  }
}

if (process.env.EAS_BUILD_PROFILE === "production") {
  const api = secureOrigin(process.env.EXPO_PUBLIC_API_BASE_URL);
  const supabase = secureOrigin(process.env.EXPO_PUBLIC_SUPABASE_URL);
  const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  const mapToken = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ?? "";
  const missing = [];
  if (!api || api === staging)
    missing.push("EXPO_PUBLIC_API_BASE_URL needs the production HTTPS origin");
  if (!supabase) missing.push("EXPO_PUBLIC_SUPABASE_URL needs an HTTPS origin");
  if (!isPublicSupabaseKey(supabaseKey))
    missing.push(
      "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY needs a publishable or legacy anon key",
    );
  if (!/^pk\.[A-Za-z0-9_.-]+$/.test(mapToken))
    missing.push("EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN needs a public Mapbox token");
  if (missing.length) {
    console.error(missing.join("\n"));
    process.exitCode = 1;
  }
}
