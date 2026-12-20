# Comparison benchmarks

From a clean checkout on Node 22 or newer, run `npm ci` followed by `npm run bench`.
The command builds the package, checks match and mismatch results, and prints
Markdown tables. No network calls or real keys are used during measurement.

## What is measured

[Serial measurements](./run.mjs) alternate a match with an equal-length mismatch.
Sizes are ASCII characters for strings and bytes for preallocated buffers.
Rotation uses strings with a match in the final slot on half of calls.
One operation checks the entire list. Every portable call is awaited.

- Throughput uses one warm-up round followed by five rounds of at least 150 ms.
  The table reports the median rate. Batches contain 1,024 synchronous or 32
  serial asynchronous calls.
- Latency uses a separate 3,000 calls per case. Percentiles use nearest ranks.
  Clock overhead matters especially for sub-microsecond measurements.
- [Concurrency](./concurrency.mjs) uses 1, 8 or 32 independent loops on 32-character
  strings. Each loop awaits one verification before starting another. Rates are
  medians of five 300 ms rounds after one warm-up. Rotation uses two keys.
- Node native calls crypto.timingSafeEqual on equal-size buffers. The @se-oss
  row calls safeCompare. The tsscmp row calls the original synchronous package.
  The sync and portable rows use tsscmp-js. These APIs have different input
  constraints and do different work.

## Reading the results

The two local runs varied substantially. CPU load, scheduling and crypto
provider queues were uncontrolled. Cases run in fixed order. Small differences
or an apparent speedup with more keys should not be interpreted as reliable
rankings. Measure your specific runtime before setting capacity targets.
These results measure performance only. They establish no security guarantees.

Both runs used Node v24.22.1 on Linux x64, Intel Core i7-1265U, with
tsscmp-js 2.0.0, tsscmp 1.0.6 and @se-oss/timing-safe-compare 1.0.0.

### Run 1

| Size | Case | ops/s | p50 µs | p95 µs | p99 µs |
| ---: | --- | ---: | ---: | ---: | ---: |
| 32 | Node native bytes | 6590319 | 0.31 | 0.51 | 2.65 |
| 32 | @se-oss strings | 2088439 | 0.59 | 0.69 | 1.01 |
| 32 | tsscmp strings | 40318 | 21.51 | 26.38 | 38.16 |
| 32 | sync strings | 38163 | 23.07 | 37.39 | 45.06 |
| 32 | sync bytes | 41162 | 21.71 | 24.27 | 35.88 |
| 32 | portable strings | 6152 | 152.04 | 313.99 | 705.17 |
| 32 | portable bytes | 5013 | 112.05 | 247.59 | 384.03 |
| 32 | any × 2 | 6356 | 134.57 | 299.75 | 764.16 |
| 32 | any × 16 | 3113 | 232.11 | 431.52 | 1061.32 |
| 256 | Node native bytes | 3127486 | 0.48 | 0.79 | 1.01 |
| 256 | @se-oss strings | 1200390 | 1.22 | 1.62 | 4.23 |
| 256 | tsscmp strings | 50782 | 28.92 | 33.96 | 42.97 |
| 256 | sync strings | 23720 | 21.02 | 39.07 | 48.68 |
| 256 | sync bytes | 25470 | 12.28 | 20.90 | 26.99 |
| 256 | portable strings | 4797 | 169.72 | 301.04 | 596.61 |
| 256 | portable bytes | 6177 | 121.51 | 644.94 | 3049.76 |
| 256 | any × 2 | 5931 | 101.48 | 215.37 | 394.31 |
| 256 | any × 16 | 4134 | 220.97 | 410.27 | 883.00 |

| Operation | In flight | Median ops/s |
| --- | ---: | ---: |
| single | 1 | 17895 |
| single | 8 | 56968 |
| single | 32 | 56110 |
| rotation | 1 | 20328 |
| rotation | 8 | 40728 |
| rotation | 32 | 40374 |

### Run 2

| Size | Case | ops/s | p50 µs | p95 µs | p99 µs |
| ---: | --- | ---: | ---: | ---: | ---: |
| 32 | Node native bytes | 18059701 | 0.13 | 0.23 | 1.21 |
| 32 | @se-oss strings | 4883372 | 0.28 | 0.31 | 0.51 |
| 32 | tsscmp strings | 122031 | 6.14 | 14.36 | 20.06 |
| 32 | sync strings | 94700 | 7.14 | 19.13 | 25.19 |
| 32 | sync bytes | 110736 | 6.63 | 14.08 | 20.40 |
| 32 | portable strings | 11709 | 54.78 | 111.85 | 171.13 |
| 32 | portable bytes | 14458 | 78.17 | 103.78 | 147.33 |
| 32 | any × 2 | 13408 | 51.08 | 101.10 | 124.83 |
| 32 | any × 16 | 10317 | 82.78 | 107.86 | 129.13 |
| 256 | Node native bytes | 4681511 | 0.26 | 0.26 | 0.29 |
| 256 | @se-oss strings | 2564765 | 0.41 | 0.56 | 1.11 |
| 256 | tsscmp strings | 108124 | 6.07 | 10.71 | 11.93 |
| 256 | sync strings | 72024 | 7.66 | 9.28 | 16.09 |
| 256 | sync bytes | 81227 | 7.27 | 17.03 | 22.76 |
| 256 | portable strings | 12052 | 51.43 | 106.25 | 168.00 |
| 256 | portable bytes | 14298 | 83.13 | 107.97 | 147.89 |
| 256 | any × 2 | 14236 | 81.06 | 107.29 | 143.44 |
| 256 | any × 16 | 10792 | 97.94 | 155.06 | 193.06 |

| Operation | In flight | Median ops/s |
| --- | ---: | ---: |
| single | 1 | 13703 |
| single | 8 | 43623 |
| single | 32 | 35930 |
| rotation | 1 | 17261 |
| rotation | 8 | 36603 |
| rotation | 32 | 39041 |

## Node compatibility entry

Run `npm run bench:compat` with the dependencies installed by `npm ci`.
The original release tables above predate this optimization. This benchmark
compares the pinned tsscmp 1.0.6, the callable Node export and the named
synchronous function. All three receive the same ASCII strings with an even
mix of matches and mismatches. Each case has one warm-up and nine measured
rounds of at least 200 ms, in batches of 256. Starting order rotates each round.

Median operations per second on Linux x64, Intel Core i7-1265U.

| Node | Characters | Original | Callable Node export | Named sync |
| --- | ---: | ---: | ---: | ---: |
| 22.24.0 | 32 | 204,217 | 197,801 | 197,893 |
| 22.24.0 | 256 | 187,912 | 181,123 | 177,421 |
| 24.22.1 | 32 | 167,627 | 169,945 | 168,618 |
| 24.22.1 | 256 | 163,520 | 156,242 | 157,424 |

The measured ranges overlap in every pair. The small lead for the callable
export at 32 characters on Node 24 did not generalize. Do not assume an
improvement over the original in production.
