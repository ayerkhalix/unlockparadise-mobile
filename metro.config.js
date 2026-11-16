const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const catalogOrigin = new URL(
  process.env.EXPO_PUBLIC_API_BASE_URL ||
    "https://unlockparadise-staging.vercel.app",
).origin;

config.server.enhanceMiddleware =
  (metroMiddleware) => (request, response, next) => {
    const path = new URL(request.url, "http://localhost");
    // Browser preview only needs the public catalog. Never relay cookies or tokens.
    if (
      request.method !== "GET" ||
      !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
        request.socket.remoteAddress,
      ) ||
      !/^\/api\/v1\/(maps|places)\/$/.test(path.pathname)
    ) {
      return metroMiddleware(request, response, next);
    }

    const upstream = new URL(path.pathname + path.search, catalogOrigin);
    void (async () => {
      try {
        const result = await fetch(upstream, {
          headers: { Accept: "application/json" },
          redirect: "error",
          signal: AbortSignal.timeout(10000),
        });
        const contentType = result.headers.get("content-type");
        if (!contentType?.includes("application/json"))
          throw new Error("Expected catalog JSON");
        const body = await result.text();
        response.writeHead(result.status, {
          "Content-Type": contentType,
          "Cache-Control": "no-store",
        });
        response.end(body);
      } catch {
        response.writeHead(502, { "Content-Type": "application/json" });
        response.end(
          JSON.stringify({ message: "Public catalog unavailable." }),
        );
      }
    })();
  };

module.exports = config;
