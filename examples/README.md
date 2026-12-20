# Strict TypeScript integrations

These examples show where to supply a comparison function. The frameworks
provide the surrounding HTTP APIs. None requires tsscmp-js.

Use Node 22.19+ or Node 24 for the repository tools. From the repository root:

```sh
npm ci
npm run test:examples
```

This builds the package, generates the Worker runtime types, checks both
strict TypeScript projects and runs Biome and the integration tests. All keys
below are disposable fixtures. Keep real credentials in server-side secret
storage, use HTTPS and avoid logging headers. The 256-character limit is an
example policy. Apply request limits and rate limiting separately.

## Hono

[The Hono handler](./hono.ts) protects GET /private with
[Bearer Auth](https://hono.dev/docs/middleware/builtin/bearer-auth).
Use the built-in token option for a fixed list if that meets your needs.
The verifyToken hook lets you apply a shared comparison policy to a key
read from the request context. Hono parses Authorization and supplies the
Bearer challenge. Use a token compatible with the Bearer header syntax.

```sh
node --require tsx/cjs <<'JS'
const { default: app } = require("./examples/hono.ts");

const bindings = { API_KEY: "local-demo" };
const headers = { Authorization: "Bearer local-demo" };

app.request("/private", { headers }, bindings).then((response) => {
  console.log(response.status); // 204
});
JS
```

Missing or rejected credentials yield 401 with WWW-Authenticate. Malformed
Bearer syntax yields 400. A missing or invalid binding cannot grant access.

## Express 5

[The Express factory](./express.ts) checks configuration before accepting
traffic. Its [route middleware](https://expressjs.com/en/guide/using-middleware/)
reads X-API-Key and calls next only after a match. Express 5 forwards
[rejected promises](https://expressjs.com/en/guide/error-handling/) to error
handlers. The test exercises this by simulating a crypto provider failure.

```sh
node --require tsx/cjs <<'JS'
const { createApp } = require("./examples/express.ts");

const app = createApp("local-demo");
app.listen(3000, "127.0.0.1");
JS
```

In another terminal, expect 204 followed by 403.

```sh
curl -i -H 'X-API-Key: local-demo' http://127.0.0.1:3000/private
curl -i http://127.0.0.1:3000/private
```

For equal-size buffers already available in Node, consider
[crypto.timingSafeEqual](https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b).
The example accepts variable-length strings without manual byte conversion.

## Cloudflare Workers

[The Worker](./worker.ts) uses a [fetch handler](https://developers.cloudflare.com/workers/runtime-apis/handlers/fetch/)
and [secret bindings](https://developers.cloudflare.com/workers/configuration/secrets/).
Use API_KEY for the active key and PREVIOUS_API_KEY only during planned
rotation. Remove the previous binding when clients have migrated. Revoke
compromised credentials immediately. The application controls that schedule.

Use [Wrangler types](https://developers.cloudflare.com/workers/languages/typescript/)
with the compatibility date in [wrangler.jsonc](./wrangler.jsonc).
The generated definitions supply ExportedHandler. Bindings are declared
explicitly so type generation needs no real credentials.

The [workerd test](../tests/worker-example.ts) checks both active keys,
retirement of the previous key, invalid configuration (503), rejected
credentials (403) and successful requests (204). The Worker protects every
request. For a single fixed-length value, Workers also provides
[timingSafeEqual](https://developers.cloudflare.com/workers/examples/protect-against-timing-attacks/).

## Keep Pages in sync

After editing, run these commands from the repository root.

```sh
npx biome check --write examples/express.ts examples/hono.ts examples/worker.ts
node tests/pages.test.mjs --update
npm run test:examples
```
