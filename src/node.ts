import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { snapshot, type Secret } from "./input";

function tag(key: Uint8Array, data: Secret): Buffer {
  const hmac = createHmac("sha256", key);
  // Native UTF-16 encoding preserves JS code units, even lone surrogates.
  if (typeof data === "string") hmac.update(data, "utf16le");
  else hmac.update(data);
  return hmac.digest();
}

/** Node-only synchronous comparison for callers that cannot await. */
export function timingSafeCompareSync(a: string, b: string): boolean;
export function timingSafeCompareSync(a: Uint8Array, b: Uint8Array): boolean;
export function timingSafeCompareSync(a: Secret, b: Secret): boolean {
  if (typeof a !== "string" || typeof b !== "string") {
    a = snapshot(a, b);
    b = snapshot(b, a);
  }
  const key = randomBytes(32);
  return timingSafeEqual(tag(key, a), tag(key, b));
}
