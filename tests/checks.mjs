import { timingSafeCompare as equal, timingSafeCompareAny as any } from "../dist/index.mjs";

export const vectors = [
  ["", "", true],
  ["abc", "ab", false],
  ["abc", "abd", false],
  ["🔑", "🔑", true],
  ["é", "e\u0301", false],
  ["\ud800", "\ufffd", false],
  ["a\0b", "a", false],
  [Uint8Array.of(2, 3).subarray(1), Uint8Array.of(3), true],
  [Uint8Array.of(0), new Uint8Array(), false],
];

export async function check() {
  for (const [a, b, expected] of vectors) {
    if (await equal(a, b) !== expected) throw Error("Comparison failed");
  }
  if (!await any("old", ["new", "old"])) throw Error("Rotation failed");
  if (await any("wrong", ["new", "old"])) throw Error("Unexpected match");
  if (await any("x", [])) throw Error("Empty list");
  const keys = ["old"];
  keys[Symbol.iterator] = function* () { yield "other"; };
  if (!await any("old", keys)) throw Error("Unexpected iteration");
  if (!await any(Uint8Array.of(1), [Uint8Array.of(1)])) throw Error("Bytes");
  for (const invalid of [new Array(1), Array(17).fill("x"), ["x", null]]) {
    await any("x", invalid).then(() => { throw Error("Invalid list accepted"); },
      error => { if (!(error instanceof TypeError || error instanceof RangeError)) throw error; });
  }
  return "passed";
}
