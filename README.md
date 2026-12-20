# tsscmp-js 2.0

Compare API keys and other opaque secrets with Web Crypto. TypeScript, ESM and CommonJS, with zero runtime dependencies.

Install with `npm install tsscmp-js@2`. Build from source with Node.js 22+ and npm.

```sh
npm ci
npm test
```

## Compare a token

```ts
import { timingSafeCompare } from "tsscmp-js";

export async function authorized(request: Request, expected: string) {
  const token = request.headers.get("x-api-key");
  if (!token || !expected) return false;
  return await timingSafeCompare(token, expected);
}
```

**Always await the result.** A Promise is truthy, even when it resolves to false.
Validate configuration separately. Two empty strings compare equal.

## Rotate a key

```ts
import { timingSafeCompareAny } from "tsscmp-js";

const active = previousKey ? [currentKey, previousKey] : [currentKey];
const allowed = Boolean(currentKey && token) && await timingSafeCompareAny(token, active);
```

Use a trusted list of up to 16 secrets. An empty list returns false. A larger list rejects with RangeError. All configured candidates are verified on a successful call.

## Synchronous Node.js migration

When migrating synchronous callers of the original tsscmp package, use the Node-only entry point.

```js
const { timingSafeCompareSync } = require("tsscmp-js/node");
const matches = timingSafeCompareSync(Buffer.of(1), Uint8Array.of(1));
```

Existing tsscmp-js 1.x string callers can keep their named import and await.
Version 2 requires Node.js 22+ for supported Node deployments and rejects implicit conversions.

## Contract and limits

- Pass strings together or Uint8Arrays together, including Node Buffers. Invalid types raise TypeError. Different lengths compare unequal.
- String equality preserves JS code units without Unicode normalization. Byte views are copied before asynchronous work starts.
- The portable API requires Web Crypto with HMAC-SHA-256. Missing support or provider failures reject the promise. Deny access on errors.
- The portable test script runs with Bun and Deno after building. See the local runtime checks below.

See [security assumptions](SECURITY.md) before integrating.

MIT. Inspired by [suryagh/tsscmp](https://github.com/suryagh/tsscmp).

## Runtime checks

After npm test, run the same portable cases in each environment.

```sh
bun tests/portable.mjs
deno run tests/portable.mjs
npx playwright install --with-deps chromium firefox webkit
npm run test:runtimes
```

Set EDGE_PATH to a Microsoft Edge executable to include that browser.
WEBKIT_PATH optionally selects a compatible Playwright WebKit launcher.
The browser suite needs a secure context. Workers must invoke the API inside
a request or another event handler.

Local verification covered Node 22 and 24, Bun, Deno, Chromium, Firefox,
WebKit, Microsoft Edge, Cloudflare workerd and Vercel Edge VM.
WebKit coverage does not certify Safari. Edge checks use local runtimes.
