import assert from "node:assert/strict";
import { timingSafeEqual } from "node:crypto";
import { cpus } from "node:os";
import { performance } from "node:perf_hooks";
import { safeCompare } from "@se-oss/timing-safe-compare";
import tsscmp from "tsscmp";
import { timingSafeCompare, timingSafeCompareAny } from "tsscmp-js";
import { timingSafeCompareSync } from "tsscmp-js/node";
import pkg from "../package.json" with { type: "json" };

const rounds = 5;
const now = () => performance.now();
const percentile = (values, p) => values[Math.ceil(p * values.length) - 1];
const ascending = (a, b) => a - b;

function cases(size) {
  const key = "a".repeat(size);
  const inputs = [key, "b".repeat(size)];
  const bytes = inputs.map(value => Buffer.from(value));
  const sync = (name, run) => ({ name, run, async: false });
  const portable = (name, run) => ({ name, run, async: true });
  const rotation = count => {
    const keys = Array.from({ length: count }, (_, i) => String(i).padStart(size, "0"));
    keys[count - 1] = key;
    return portable("any × " + count, i => timingSafeCompareAny(inputs[i], keys));
  };
  return [
    sync("Node native bytes", i => timingSafeEqual(bytes[i], bytes[0])),
    sync("@se-oss strings", i => safeCompare(inputs[i], key)),
    sync("tsscmp strings", i => tsscmp(inputs[i], key)),
    sync("sync strings", i => timingSafeCompareSync(inputs[i], key)),
    sync("sync bytes", i => timingSafeCompareSync(bytes[i], bytes[0])),
    portable("portable strings", i => timingSafeCompare(inputs[i], key)),
    portable("portable bytes", i => timingSafeCompare(bytes[i], bytes[0])),
    rotation(2), rotation(16),
  ];
}

// Time throughput in batches, independently of per-call clock sampling.
async function measure({ run, async }) {
  assert.equal(await run(0), true);
  assert.equal(await run(1), false);
  const rates = [], samples = [];
  const batch = async ? 32 : 1024;
  for (let round = -1; round < rounds; round++) {
    let calls = 0, hits = 0;
    const start = now();
    do {
      for (let i = 0; i < batch; i++) {
        const result = run(i & 1);
        hits += Number(async ? await result : result);
      }
      calls += batch;
    } while (now() - start < 150);
    const elapsed = now() - start;
    assert.equal(hits, calls / 2);
    if (round >= 0) rates.push(calls * 1000 / elapsed);
  }
  for (let i = 0; i < 3000; i++) {
    const start = now();
    const result = run(i & 1);
    if (async) await result;
    samples.push((now() - start) * 1000);
  }
  rates.sort(ascending);
  samples.sort(ascending);
  return [Math.round(percentile(rates, .5)), ...[.5, .95, .99].map(p => percentile(samples, p).toFixed(2))];
}

console.log(process.version, process.platform, process.arch, cpus()[0].model);
console.log("tsscmp-js", pkg.version, "tsscmp", pkg.devDependencies.tsscmp,
  "@se-oss/timing-safe-compare", pkg.devDependencies["@se-oss/timing-safe-compare"]);
console.log("| Size | Case | ops/s | p50 µs | p95 µs | p99 µs |");
console.log("| ---: | --- | ---: | ---: | ---: | ---: |");
for (const size of [32, 256]) {
  for (const entry of cases(size)) {
    console.log("| " + [size, entry.name, ...await measure(entry)].join(" | ") + " |");
  }
}
