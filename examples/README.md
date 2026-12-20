# API key integration examples

From the repository root, run `npm ci` and `npm run test:examples`. The tests build the library and exercise each handler with synthetic keys. They require no accounts or network services. The frameworks and workerd are development dependencies only.

These examples protect a single route using a server-side key. Send a single
`X-API-Key` header over HTTPS in production. Use printable, high-entropy ASCII
tokens without whitespace or commas. The examples limit the header to 256
characters before calling the library. Configure request limits and rate
limiting at the service boundary. Never log the header.

## Express 5

[express.mjs](./express.mjs) exports a factory that validates the key at startup.
It uses the synchronous Node entry point for a short token. Synchronous work
occupies the event loop, so measure it under your expected load.

After building, start a local server with a disposable fixture.

```sh
node --input-type=module <<'JS'
import { createApp } from "./examples/express.mjs";

const app = createApp("local-demo");

app.listen(3000, "127.0.0.1");
JS
```

From another terminal, expect 204 followed by 401.

```sh
curl -i -H 'X-API-Key: local-demo' http://127.0.0.1:3000/private
curl -i http://127.0.0.1:3000/private
```

## Hono

[hono.mjs](./hono.mjs) reads the API_KEY environment binding on each request.
Pass bindings directly to Hono to exercise the route without a server.

```sh
node --input-type=module <<'JS'
import app from "./examples/hono.mjs";

const environment = { API_KEY: "local-demo" };
const headers = { "X-API-Key": "local-demo" };

const response = await app.request("/private", { headers }, environment);

console.log(response.status); // 204
JS
```

## Cloudflare Workers

[worker.mjs](./worker.mjs) exports a module Worker. Configure API_KEY as a
secret binding. During a planned migration, set PREVIOUS_API_KEY to the old
value and API_KEY to the new value. Remove PREVIOUS_API_KEY once clients have
switched. For a compromised key, remove it immediately. The library does not
schedule expiry or propagate configuration changes.

The [workerd test](../tests/worker-example.mjs) runs the actual fetch handler
inside a local Worker with synthetic bindings. It checks both active keys,
retirement of the old key and missing or empty configuration.
