export const developmentCallback = "unlockparadise://auth/callback";

export type AuthCallback = {
  nonce: string;
  flowId: string;
  code: string | null;
};

export function parseAuthCallback(value: string): AuthCallback | null {
  if (
    !value.startsWith(developmentCallback + "?") ||
    value.length > 8192 ||
    /[\\\u0000-\u001f]/.test(value)
  )
    return null;
  try {
    const url = new URL(value);
    if (url.hash || url.username || url.password || url.port) return null;
    const params = url.searchParams;
    const allowed = [
      "flow",
      "sb_flow_id",
      "code",
      "error",
      "error_code",
      "error_description",
    ];
    for (const key of params.keys()) {
      if (!allowed.includes(key) || params.getAll(key).length !== 1)
        return null;
    }
    const nonce = params.get("flow") || "";
    const flowId = params.get("sb_flow_id") || "";
    const code = params.get("code");
    if (
      !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(nonce) ||
      !/^[a-zA-Z0-9_-]{8,64}$/.test(flowId)
    )
      return null;
    if (params.has("error")) return code ? null : { nonce, flowId, code: null };
    if (!code || !/^[a-zA-Z0-9._~-]{1,4096}$/.test(code)) return null;
    return { nonce, flowId, code };
  } catch {
    return null;
  }
}

let staged: AuthCallback | null = null;
export function stageAuthCallback(value: string) {
  const parsed = parseAuthCallback(value);
  if (parsed) staged = parsed;
  return Boolean(parsed);
}

export function takeAuthCallback() {
  const callback = staged;
  staged = null;
  return callback;
}
