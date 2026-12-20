import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { timingSafeCompare as equal, timingSafeCompareAny as any } from "tsscmp-js";
import { timingSafeCompareSync as sync } from "tsscmp-js/node";
import { vectors } from "./portable.mjs";

test("Node sync matches portable vectors", () => {
  for (const [a, b, expected] of vectors) assert.equal(sync(a, b), expected);
});
test("CommonJS entry points", async () => {
  const require = createRequire(import.meta.url);
  assert.equal(await require("tsscmp-js").timingSafeCompare("a", "a"), true);
  assert.equal(require("tsscmp-js/node").timingSafeCompareSync("a", "b"), false);
});
test("mixed or invalid types fail even after a match", async () => {
  for (const value of [null, undefined, 0, {}, new Uint8Array()]) {
    await assert.rejects(equal("a", value), TypeError);
    assert.throws(() => sync("a", value), TypeError);
    await assert.rejects(any("a", ["a", value]), TypeError);
  }
});
test("rotation boundaries", async () => {
  assert.equal(await any("a", []), false);
  assert.equal(await any("a", Array(16).fill("a")), true);
  await assert.rejects(any("a", Array(17).fill("a")), RangeError);
  await assert.rejects(any("a", "a"), TypeError);
});
test("Buffer and Uint8Array snapshots", async () => {
  const bytes = Buffer.of(1);
  const candidate = Uint8Array.of(1);
  const result = any(bytes, [candidate]);
  bytes[0] = 2;
  candidate[0] = 3;
  assert.equal(await result, true);
});
test("missing Web Crypto rejects", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  try {
    Object.defineProperty(globalThis, "crypto", { value: undefined, configurable: true });
    await assert.rejects(equal("a", "a"), /Web Crypto/);
  } finally {
    Object.defineProperty(globalThis, "crypto", descriptor);
  }
});
test("only genuine byte views, including cross-realm views", async () => {
  const { runInNewContext } = await import("node:vm");
  const foreign = runInNewContext("Uint8Array.of(7)");
  assert.equal(await equal(foreign, Buffer.of(7)), true);
  for (const invalid of [Object.create(Uint8Array.prototype), new Uint8ClampedArray(), new DataView(new ArrayBuffer(0))]) {
    await assert.rejects(equal(invalid, new Uint8Array()), TypeError);
    assert.throws(() => sync(invalid, new Uint8Array()), TypeError);
  }
});
test("all candidates are verified and provider failures propagate", async (t) => {
  const subtle = globalThis.crypto.subtle;
  const verify = t.mock.method(subtle, "verify");
  assert.equal(await any("x", ["x", "y", "z"]), true);
  assert.equal(verify.mock.callCount(), 3);
  verify.mock.mockImplementationOnce(async () => { throw Error("provider failure"); });
  await assert.rejects(any("x", ["x", "x"]), /provider failure/);
});
