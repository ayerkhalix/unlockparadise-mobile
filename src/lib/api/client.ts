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
type RequestOptions = {
  signal?: AbortSignal;
  auth?: "none" | "required";
  owner?: string;
};

/** Only this configured origin receives a bearer token. No token or body is logged. */
export function createApiClient({
  baseUrl,
  getToken = async () => null,
  recoverToken = async () => null,
  fetcher = fetch,
  timeoutMs = 12000,
}: {
  baseUrl: string;
  getToken?: (owner?: string) => Promise<string | null>;
  recoverToken?: (owner: string, token: string) => Promise<string | null>;
  fetcher?: typeof fetch;
  timeoutMs?: number;
}) {
  const origin = validateApiOrigin(baseUrl);
  async function request<T>(
    url: URL,
    options: RequestOptions & { publicPlacePreview?: true },
    decode: (response: Response) => Promise<T>,
    redirect: RequestRedirect = "error",
    mutation?: {
      method: "PATCH" | "POST" | "PUT" | "DELETE";
      body: string | FormData;
      headers?: Record<string, string>;
    },
  ) {
    const controller = new AbortController();
    const abort = () => controller.abort(options.signal?.reason);
    options.signal?.addEventListener("abort", abort, { once: true });
    if (options.signal?.aborted) abort();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const checkAbort = () => {
      if (controller.signal.aborted)
        throw controller.signal.reason ?? new Error("Request aborted.");
    };
    try {
      checkAbort();
      const token =
        options.auth === "required" ? await getToken(options.owner) : null;
      if (options.auth === "required" && !token)
        throw new ApiError(401, "Sign in to continue.");
      const send = (bearer: string | null) => {
        checkAbort();
        const headers: Record<string, string> = {
          ...mutation?.headers,
          Accept: redirect === "manual" ? "image/*" : "application/json",
        };
        if (bearer) headers.Authorization = `Bearer ${bearer}`;
        if (typeof mutation?.body === "string")
          headers["Content-Type"] = "application/json";
        return fetcher(url.toString(), {
          ...mutation,
          headers,
          signal: controller.signal,
          redirect,
          credentials: "omit",
        });
      };
      let response = await send(token);
      if (response.status === 401 && token && options.owner && !mutation) {
        checkAbort();
        const replacement = await recoverToken(options.owner, token);
        if (replacement && replacement !== token)
          response = await send(replacement);
      }
      if (
        !response.ok &&
        !(redirect === "manual" && response.status === 307) &&
        !(options.publicPlacePreview && response.status === 403)
      ) {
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
            (!mutation
              ? "Unable to load this right now. Try again."
              : "Unable to confirm this save. Try again."),
        );
      }
      return await decode(response);
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", abort);
    }
  }
  function apiUrl(path: string) {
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
    return url;
  }

  function json<T>(decoder: Decoder<T>) {
    return async (response: Response) => {
      if (!response.headers.get("content-type")?.includes("application/json"))
        throw new ApiError(502, "The service returned an unexpected response.");
      return decoder.parse(await response.json());
    };
  }

  function write<T>(
    method: "PATCH" | "POST" | "PUT" | "DELETE",
    path: string,
    decoder: Decoder<T>,
    payload: object,
    owner: string,
    signal?: AbortSignal,
  ) {
    const url = apiUrl(path);
    if (!owner || !url.pathname.startsWith("/api/v1/"))
      throw new Error("An account and versioned API path are required.");
    return request(
      url,
      { auth: "required", owner, signal },
      json(decoder),
      "error",
      {
        method,
        body: JSON.stringify(payload),
      },
    );
  }

  return {
    async getPublicPlacePreview<T>(
      identifier: string,
      decoder: Decoder<T>,
      signal?: AbortSignal,
    ): Promise<T> {
      if (!/^[a-zA-Z0-9-]{1,120}$/.test(identifier))
        throw new Error("Invalid destination identifier.");
      return request(
        apiUrl(`/api/v1/places/${identifier}/`),
        { signal, publicPlacePreview: true },
        json(decoder),
      );
    },
    async get<T>(
      path: string,
      decoder: Decoder<T>,
      options: RequestOptions = {},
    ): Promise<T> {
      return request(apiUrl(path), options, json(decoder));
    },
    async patch<T>(
      path: string,
      decoder: Decoder<T>,
      payload: object,
      owner: string,
      signal?: AbortSignal,
    ): Promise<T> {
      return write("PATCH", path, decoder, payload, owner, signal);
    },
    write,
    sendSupportMessage<T>(
      decoder: Decoder<T>,
      payload: {
        name: string;
        email: string;
        message: string;
        topic?: "Inquiry" | "Partnership Proposal" | "Other";
      },
      signal?: AbortSignal,
    ) {
      return request(
        apiUrl("/api/v1/contact/"),
        { signal },
        json(decoder),
        "error",
        {
          method: "POST",
          headers: { Origin: origin },
          body: JSON.stringify(payload),
        },
      );
    },
    registerEmail<T>(
      decoder: Decoder<T>,
      payload: {
        email: string;
        password: string;
        confirm_password: string;
        terms: true;
      },
      signal?: AbortSignal,
    ) {
      const { email, password, confirm_password, terms } = payload;
      return request(
        new URL("/api/auth/join/", origin),
        { auth: "none", signal },
        json(decoder),
        "error",
        {
          method: "POST",
          headers: { Origin: origin },
          body: JSON.stringify({ email, password, confirm_password, terms }),
        },
      );
    },
    async acceptAccountTerms<T>(decoder: Decoder<T>, owner: string) {
      if (!owner) throw new Error("An account is required.");
      return request(
        new URL("/api/auth/complete-account/", origin),
        { auth: "required", owner },
        json(decoder),
        "error",
        { method: "POST", body: JSON.stringify({ terms: true }) },
      );
    },
    async uploadProfilePhoto<T>(
      body: FormData,
      decoder: Decoder<T>,
      owner: string,
      signal?: AbortSignal,
    ) {
      if (!owner) throw new Error("An account is required.");
      return request(
        new URL("/api/profile/photo/", origin),
        { auth: "required", owner, signal },
        json(decoder),
        "error",
        { method: "POST", body },
      );
    },
    getMediaLocation(
      id: string,
      width: number | undefined,
      owner: string,
      signal?: AbortSignal,
    ) {
      if (
        !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ||
        (width !== undefined && ![256, 384, 640, 1080, 1920].includes(width))
      )
        throw new Error("Unsupported image request.");
      const url = new URL(`/api/media/${id}/`, origin);
      if (width !== undefined) url.searchParams.set("width", String(width));
      return request(
        url,
        { auth: "required", owner, signal },
        async (response) =>
          response.status === 307 ? response.headers.get("location") : null,
        "manual",
      );
    },
  };
}
