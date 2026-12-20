import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import original from "tsscmp";
import compare, { timingSafeCompare, timingSafeCompareAny } from "tsscmp-js";
import { timingSafeCompareSync } from "tsscmp-js/node";

const require = createRequire(import.meta.url);

test("callable CommonJS and default ESM imports retain named promises", async () => {
  const cjs = require("tsscmp-js");
  assert.equal(compare, cjs);
  assert.equal(cjs("a", "a"), true);
  assert.equal(cjs("a", "b"), false);
  assert.equal(cjs.timingSafeCompare, timingSafeCompare);
  assert.equal(cjs.timingSafeCompareAny, timingSafeCompareAny);
  assert.ok(timingSafeCompare("a", "b") instanceof Promise);
  await assert.rejects(timingSafeCompare(undefined, undefined), TypeError);
});

test("legacy calls agree with the pinned original including strict identity", () => {
  const values = [null, undefined, true, false, 1, 0, -0, NaN, 1n, "1", "", "abc", "ABC",
    "é", "e\u0301", "\ud800", "\ufffd", "🚀", Symbol("s"), () => 1, {}, {}, [1], [1],
    Buffer.of(1), Buffer.of(1), Uint8Array.of(1), Uint8Array.of(1)];
  for (const a of values) {
    for (const b of values) assert.equal(compare(a, b), original(a, b));
  }
  assert.equal(compare(), original());
  assert.equal(compare("a"), original("a"));
  assert.throws(() => compare(Object.create(null), "x"), TypeError);
  assert.equal(compare(Buffer.of(1), Buffer.of(1)), false);
  assert.equal(timingSafeCompareSync(Buffer.of(1), Buffer.of(1)), true);
});

test("native encoding preserves code units and exact Unicode equality", () => {
  for (const length of [0, 1, 31, 256, 4096]) {
    const prefix = "x".repeat(length);
    for (const tail of ["\ud800", "\udfff", "\u0000", "🚀", "\ufffd"]) {
      assert.equal(timingSafeCompareSync(prefix + tail, prefix + tail), true);
      assert.equal(timingSafeCompareSync(prefix + tail, prefix + tail + "a"), false);
    }
  }
});

test("legacy comparison propagates randomness failures", t => {
  const crypto = require("node:crypto");
  t.mock.method(crypto, "randomBytes", () => { throw Error("randomness unavailable"); });
  assert.throws(() => compare("x", "x"), /randomness unavailable/);
});
