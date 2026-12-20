# tsscmp-js

[![Tests](https://github.com/tonysantana1492/tsscmp-js/actions/workflows/test.yml/badge.svg)](https://github.com/tonysantana1492/tsscmp-js/actions/workflows/test.yml)
[![npm](https://img.shields.io/npm/v/tsscmp-js)](https://www.npmjs.com/package/tsscmp-js)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

Accept both keys while clients migrate, then remove the old one. Compare
strings or bytes of different lengths with one API across runtimes.
Keep existing tsscmp imports on Node.js 22+. Zero runtime dependencies.

**[Try the live rotation demo](https://tonysantana1492.github.io/tsscmp-js/#examples)**

## Install from [npm](https://www.npmjs.com/package/tsscmp-js)

### New projects

```sh
npm install tsscmp-js
```

### Migrate from tsscmp on Node.js 22+

```sh
npm install tsscmp@npm:tsscmp-js@2
```

Commit the updated lockfile. Choose one command per project.

Existing CommonJS callers keep the same synchronous boolean result.

```js
const compare = require("tsscmp");

const valid = compare("expected", "received"); // false, never a Promise
```

Node ESM callers can keep `import compare from "tsscmp"`. The alias only
changes the direct dependency. It does not replace nested copies or support
private imports such as `tsscmp/lib/index`. For TypeScript, the callable Node entry supports
NodeNext and, starting in 2.0.1, CommonJS with legacy Node resolution
and esModuleInterop. Browser bundles should use the named APIs.

Node 20 reached [end of life](https://nodejs.org/en/about/eol) in 2026.
Use an actively maintained Node release satisfying the Node 22 minimum.

**Check for missing credentials first.** As in tsscmp 1.0.6, two undefined
values compare equal. Separate buffers compare unequal even with identical
contents. Use the named APIs for byte comparison, strict validation and
portable code. When installing under the alias, import those APIs from
`tsscmp` and `tsscmp/node` instead of the package names shown below.

[Compare features and performance](https://tonysantana1492.github.io/tsscmp-js/#compare)

### Migration tests

[View the compatibility matrix](https://tonysantana1492.github.io/tsscmp-js/#compatibility)
for ten npm packages across nine repositories. We ran the linked
upstream test files or directories on Node 22 and 24 with each comparator using the same
[locked test environment](migration/). Check your own supported Node
versions and run your suite before adopting the alias.

## Compare libraries

| Feature | **tsscmp-js 2.0** | [tsscmp 1.0.6](https://github.com/suryagh/tsscmp) | [`@se-oss/timing-safe-compare` 1.0.0](https://github.com/shahradelahi/timing-safe-compare) | [Node Crypto 24](https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b) |
| --- | :---: | :---: | :---: | :---: |
| String comparison | ![Yes][included] | ![Yes][yes] | ![Yes][yes] | ![No][no] |
| Uint8Array comparison | ![Yes][included] | — | ![Yes][yes] | ![Yes][yes] |
| TypeScript support¹ | ![Yes][included] | ![No][no] | ![Yes][yes] | ![Yes][yes] |
| Synchronous API | ![Yes][included] | ![Yes][yes] | ![Yes][yes] | ![Yes][yes] |
| Asynchronous API | ![Yes][included] | ![No][no] | ![No][no] | ![No][no] |
| Portable Web Crypto implementation | ![Yes][included] | ![No][no] | — | ![No][no] |
| Browser support | ![Yes][included] | ![No][no] | ![Yes][yes] | ![No][no] |
| Multiple secrets per call | ![Yes][included] | ![No][no] | ![No][no] | ![No][no] |
| Unequal byte lengths without throwing | ![Yes][included] | — | ![No][no] | ![No][no] |
| Reproducible project benchmarks | ![Yes][included] | — | — | — |
| Locally verified Edge compatibility | ![Yes][included] | — | — | — |

![Yes][yes] Supported · ![No][no] Unavailable in the compared API · — Not verified or not applicable.

[yes]: https://raw.githubusercontent.com/tonysantana1492/tsscmp-js/main/docs/icons/yes.svg
[included]: https://raw.githubusercontent.com/tonysantana1492/tsscmp-js/main/docs/icons/included.svg
[no]: https://raw.githubusercontent.com/tonysantana1492/tsscmp-js/main/docs/icons/no.svg

¹ Node types come from @types/node. Node Crypto refers to crypto.timingSafeEqual.
Byte rows use the named byte APIs. Local Edge checks used Cloudflare workerd and Vercel Edge VM.

For fixed-size Node buffers, the native function is fastest in [our benchmarks](#performance).

## Verify a request

```ts
import { timingSafeCompare } from "tsscmp-js";

export async function authorized(
  request: Request,
  expected: string,
) {
  const token = request.headers.get("x-api-key");

  if (!expected || !token || token.length > 256) {
    return false;
  }

  return await timingSafeCompare(token, expected);
}
```

**Always await the portable API.** A Promise is truthy even if it resolves to
false. Deny access on errors. Validate configuration separately because two
empty strings compare equal. The 256-character limit is an example policy.

## Choose an API

| Import | Function | Result | Use case |
| --- | --- | --- | --- |
| `tsscmp-js` | `timingSafeCompare(providedKey, expectedKey)` | `Promise<boolean>` | One secret with Web Crypto |
| `tsscmp-js` | `timingSafeCompareAny(input, keys)` | `Promise<boolean>` | Up to 16 active secrets |
| `tsscmp-js/node` | `timingSafeCompareSync(providedKey, expectedKey)` | `boolean` | Synchronous Node code |

Use strings together or byte arrays together. Node Buffers are supported.
Different lengths return false. Mixed types raise TypeError. Strings preserve
JavaScript code units without Unicode normalization. Byte inputs are copied
before asynchronous work begins.

### Rotate a key

```ts
import { timingSafeCompareAny } from "tsscmp-js";

export async function accepts(
  token: string,
  current: string,
  previous?: string,
) {
  if (!current || !token || token.length > 256) {
    return false;
  }

  const keys = previous ? [current, previous] : [current];

  return await timingSafeCompareAny(token, keys);
}
```

Keep the previous key only during a planned transition. Remove it from
configuration to retire it. All entries are verified on a successful call.
An empty list returns false. More than 16 entries reject with RangeError.
The caller manages expiry, revocation and distribution of keys.

### Named APIs for new code and tsscmp-js 1.x

Existing tsscmp-js string callers can keep the named import and await.
The named functions reject implicit conversions. For synchronous byte comparisons on Node.js 22+, use the Node entry point.

```js
const { timingSafeCompareSync } = require("tsscmp-js/node");

const matches = timingSafeCompareSync(
  Buffer.of(1),
  Uint8Array.of(1),
);
```

## When to use tsscmp-js

If your inputs are already equal-size byte arrays on Node or Workers, the
native comparison is a good fit. For a static Bearer token, Hono already
offers middleware. Consider tsscmp-js when you want the same string and
byte API across runtimes, a small rotation window, or a migration from
tsscmp without changing direct imports. It does not issue, expire or
revoke keys.

### Test the implementation

The [TypeScript examples](./examples/README.md) cover Bearer challenges,
asynchronous middleware and key rotation. [View the code on Pages](https://tonysantana1492.github.io/tsscmp-js/#integrations).
The repository tools require Node 22.19+ or Node 24.

```sh
npm ci
npm run test:examples
```

This runs strict TypeScript, Biome, HTTP tests and a local Worker.
The examples are development-only. Frameworks do not require this package.

## Performance

The [compatibility benchmark](./benchmarks/README.md#node-compatibility-entry)
compares the new callable export with tsscmp 1.0.6 in alternating order.
Results were close, with no consistent speed advantage across Node versions.

### Earlier v2.0.0 release measurements

The following runs predate the native UTF-16 optimization and callable export.

Median throughput across five rounds, in operations per second, for 32 ASCII
characters or 32 prepared bytes on Node 24.22.1, Linux x64, Intel i7-1265U.

| Serial operation | Run 1 | Run 2 |
| --- | ---: | ---: |
| Node crypto.timingSafeEqual, equal-size bytes | 6,590,319 | 18,059,701 |
| @se-oss/timing-safe-compare, strings | 2,088,439 | 4,883,372 |
| tsscmp, strings | 40,318 | 122,031 |
| tsscmp-js sync, strings | 38,163 | 94,700 |
| tsscmp-js portable, strings | 6,152 | 11,709 |
| tsscmp-js portable, 16 keys per call | 3,113 | 10,317 |

For fixed-length bytes already available in Node, the native primitive is
the fastest option here. tsscmp-js generates a fresh HMAC key per call and
supports unequal lengths. The portable API also awaits Web Crypto operations.
The runs show substantial variability. Use [the complete benchmark](./benchmarks/README.md)
for latency percentiles, concurrent calls, larger inputs and reproduction steps.

## Security and runtime support

Read the [security model](./SECURITY.md) before deployment. Runtime can depend
on input length and candidate count. No independent audit has been performed.
Use dedicated password verification for stored passwords. Keep server secrets
out of browser code.

The portable API requires Web Crypto with HMAC-SHA-256. Use a secure context
in browsers and invoke the API inside a Worker event handler. Local checks
cover Node 22 and 24, Bun, Deno, Chromium, Firefox, WebKit, Microsoft Edge,
Cloudflare workerd and Vercel Edge VM. Safari and hosted edge deployments
were not tested directly.

## Development

```sh
npm ci
npm test
bun tests/portable.mjs
deno run tests/portable.mjs
npx playwright install --with-deps chromium firefox webkit
npm run test:runtimes
npm run test:package
npm run bench:compat
npm run bench
```

Set EDGE_PATH to a Microsoft Edge executable to include it in the browser run.
WEBKIT_PATH optionally selects a compatible Playwright WebKit launcher.

[MIT](./LICENSE) · Inspired by [suryagh/tsscmp](https://github.com/suryagh/tsscmp).
