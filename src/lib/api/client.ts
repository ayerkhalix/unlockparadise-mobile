import { validateApiOrigin } from "./config";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
type Decoder<T> = { parse: (value: unknown) => T };
type RequestOptions = { signal?: AbortSignal; auth?: "none" | "required" };

/** Only this configured origin receives a bearer token. No token or body is logged. */
export function createApiClient({
  baseUrl,
  getToken = async () => null,
  fetcher = fetch,
  timeoutMs = 12000,
}: {
  baseUrl: string;
  getToken?: () => Promise<string | null>;
  fetcher?: typeof fetch;
  timeoutMs?: number;
}) {
  const origin = validateApiOrigin(baseUrl);
  return {
    async get<T>(
      path: string,
      decoder: Decoder<T>,
      options: RequestOptions = {},
    ): Promise<T> {
      if (
        !/^\/api\/(?:v1|health)(?:\/|\?|$)/.test(path) ||
        /[\\\r\n\u0000-\u001f]/.test(path)
      )
        throw new Error("Unsupported API path.");
      const url = new URL(path, origin);
      if (
        url.origin !== origin ||
        !/^\/api\/(?:v1|health)(?:\/|$)/.test(url.pathname)
      )
        throw new Error("API destination refused.");
      const headers: Record<string, string> = { Accept: "application/json" };
      if (options.auth === "required") {
        const token = await getToken();
        if (!token) throw new ApiError(401, "Sign in to continue.");
        headers.Authorization = `Bearer ${token}`;
      }
      const controller = new AbortController();
      const abort = () => controller.abort(options.signal?.reason);
      options.signal?.addEventListener("abort", abort, { once: true });
      if (options.signal?.aborted) abort();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetcher(url.toString(), {
          headers,
          signal: controller.signal,
          redirect: "error",
          credentials: "omit",
        });
        if (!response.ok) {
          const messages: Record<number, string> = {
            401: "Sign in to continue.",
            403: "This feature needs Explorer+.",
            404: "This content is unavailable.",
            409: "This changed on another device. Reload before saving.",
            429: "Please wait a moment and try again.",
          };
          throw new ApiError(
            response.status,
            messages[response.status] ||
              "Unable to load this right now. Try again.",
          );
        }
        if (!response.headers.get("content-type")?.includes("application/json"))
          throw new ApiError(
            502,
            "The service returned an unexpected response.",
          );
        return decoder.parse(await response.json());
      } finally {
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", abort);
      }
    },
  };
}
