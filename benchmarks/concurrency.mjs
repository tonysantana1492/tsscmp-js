import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { timingSafeCompare, timingSafeCompareAny } from "tsscmp-js";

const key = "a".repeat(32);
const inputs = [key, "b".repeat(32)];
const keys = ["c".repeat(32), key];
const cases = {
  single: input => timingSafeCompare(input, key),
  rotation: input => timingSafeCompareAny(input, keys),
};

console.log("| Operation | In flight | Median ops/s |");
console.log("| --- | ---: | ---: |");
for (const [name, compare] of Object.entries(cases)) {
  for (const width of [1, 8, 32]) {
    const rates = [];
    for (let round = -1; round < 5; round++) {
      const start = performance.now();
      const workers = Array.from({ length: width }, async () => {
        let calls = 0, hits = 0;
        do {
          hits += Number(await compare(inputs[calls & 1]));
          calls++;
        } while (performance.now() - start < 300);
        assert.equal(hits, Math.ceil(calls / 2));
        return calls;
      });
      const calls = await Promise.all(workers);
      const elapsed = performance.now() - start;
      if (round >= 0) rates.push(calls.reduce((a, b) => a + b, 0) * 1000 / elapsed);
    }
    console.log("| " + [name, width, Math.round(rates.sort((a,b) => a-b)[2])].join(" | ") + " |");
  }
}
