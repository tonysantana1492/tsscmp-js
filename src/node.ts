import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { snapshot, type Secret } from "./input";

/** Node-only synchronous comparison for callers that cannot await. */
export function timingSafeCompareSync(a: string, b: string): boolean;
export function timingSafeCompareSync(a: Uint8Array, b: Uint8Array): boolean;
export function timingSafeCompareSync(a: Secret, b: Secret): boolean {
  const left = snapshot(a, a);
  const right = snapshot(b, a);
  const key = randomBytes(32);
  const tag = (data: Uint8Array) => createHmac("sha256", key).update(data).digest();
  return timingSafeEqual(tag(left), tag(right));
}
