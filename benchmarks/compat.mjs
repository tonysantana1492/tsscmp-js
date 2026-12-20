import assert from "node:assert/strict";
import { cpus } from "node:os";
import original from "tsscmp";
import legacy from "tsscmp-js";
import { timingSafeCompareSync as sync } from "tsscmp-js/node";

console.log(process.version, process.platform, process.arch, cpus()[0].model);
for (const length of [32, 256]) {
  const a = "a".repeat(length), b = "b".repeat(length);
  const entries = Object.entries({ original, legacy, sync });
  const samples = { original: [], legacy: [], sync: [] };
  // Rotate first position so each implementation starts three measured rounds.
  for (let round = -1; round < 9; round++) {
    for (const [name, compare] of entries) {
      let calls = 0, matches = 0;
      const start = performance.now();
      do {
        for (let i = 0; i < 256; i++) matches += Number(compare(a, i % 2 ? a : b));
        calls += 256;
      } while (performance.now() - start < 200);
      const rate = calls * 1000 / (performance.now() - start);
      assert.equal(matches, calls / 2);
      if (round >= 0) samples[name].push(rate);
    }
    entries.push(entries.shift());
  }
  for (const [name, values] of Object.entries(samples)) {
    const sorted = values.sort((a,b) => a-b).map(Math.round);
    console.log(length, name, "median ops/s", sorted[4], "range", sorted[0], sorted[8]);
  }
}
