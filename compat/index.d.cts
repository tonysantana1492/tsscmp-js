import type * as portable from "../dist/index.js";

/** Synchronous tsscmp 1.x compatibility. Validate both inputs before use. */
declare function timeSafeCompare(a: unknown, b: unknown): boolean;
declare namespace timeSafeCompare {
  const timingSafeCompare: typeof portable.timingSafeCompare;
  const timingSafeCompareAny: typeof portable.timingSafeCompareAny;
}
export = timeSafeCompare;
