import { snapshot, type Secret } from "./input";

async function compare(input: Secret, candidates: readonly Secret[]): Promise<boolean> {
  if (!Array.isArray(candidates)) throw new TypeError("Expected an array of secrets");
  const count = candidates.length;
  if (count > 16) throw new RangeError("At most 16 secrets are supported");

  // Capture mutable views before the first await, including Buffer slices.
  const data = snapshot(input, input);
  const values: Uint8Array<ArrayBuffer>[] = [];
  for (let i = 0; i < count; i++) {
    if (!Object.hasOwn(candidates, i)) throw new TypeError("Missing secret");
    values.push(snapshot(candidates[i], input));
  }
  if (!values.length) return false;

  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error("Web Crypto is required");
  const key = await subtle.generateKey(
    { name: "HMAC", hash: "SHA-256", length: 256 },
    false,
    ["sign", "verify"]
  );
  const tag = await subtle.sign("HMAC", key, data);
  const results = await Promise.all(
    values.map(value => subtle.verify("HMAC", key, tag, value))
  );
  return results.reduce((count, match) => count + Number(match), 0) > 0;
}

/** Compare two secrets of the same type. Always await the result. */
export function timingSafeCompare(a: string, b: string): Promise<boolean>;
export function timingSafeCompare(a: Uint8Array, b: Uint8Array): Promise<boolean>;
export function timingSafeCompare(a: Secret, b: Secret): Promise<boolean> {
  return compare(a, [b]);
}

/** Check all candidates, up to 16, for example during key rotation. */
export function timingSafeCompareAny(input: string, candidates: readonly string[]): Promise<boolean>;
export function timingSafeCompareAny(input: Uint8Array, candidates: readonly Uint8Array[]): Promise<boolean>;
export function timingSafeCompareAny(input: Secret, candidates: readonly Secret[]): Promise<boolean> {
  return compare(input, candidates);
}
