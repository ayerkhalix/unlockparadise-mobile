import { CryptoDigestAlgorithm, digest, getRandomValues } from "expo-crypto";

export function preparePkceCrypto() {
  if (typeof TextEncoder === "undefined" || typeof btoa === "undefined")
    return false;

  // Supabase's PKCE client needs Web Crypto. Supply the missing operations
  // through Expo's native crypto module when the host does not provide them.
  try {
    if (!globalThis.crypto) {
      Object.defineProperty(globalThis, "crypto", {
        configurable: true,
        value: {},
      });
    }
    const crypto = globalThis.crypto;
    if (typeof crypto.getRandomValues !== "function")
      Object.defineProperty(crypto, "getRandomValues", {
        value: getRandomValues,
      });
    if (typeof crypto.subtle?.digest !== "function") {
      const subtle = crypto.subtle || {};
      Object.defineProperty(subtle, "digest", {
        value: (algorithm: string, data: BufferSource) => {
          if (algorithm !== "SHA-256")
            throw new Error("Unsupported digest algorithm.");
          return digest(CryptoDigestAlgorithm.SHA256, data);
        },
      });
      if (!crypto.subtle)
        Object.defineProperty(crypto, "subtle", { value: subtle });
    }
    return true;
  } catch {
    return false;
  }
}
