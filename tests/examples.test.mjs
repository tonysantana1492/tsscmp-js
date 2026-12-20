import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { build } from "esbuild";
import { createApp } from "../examples/express.mjs";
import hono from "../examples/hono.mjs";
import { runWorker } from "./workerd.mjs";

const key = "example-only";
async function exercise(request) {
  for (const [token, expected] of [
    [null, 401], ["", 401], ["wrong", 401], ["x".repeat(257), 401], [key, 204],
  ]) {
    const headers = token === null ? {} : { "x-api-key": token };
    const response = await request({ headers });
    assert.equal(response.status, expected);
    await response.text();
  }
}

test("Express over loopback HTTP", async t => {
  assert.throws(() => createApp(""), /API_KEY/);
  const server = createApp(key).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  await exercise(init => fetch("http://127.0.0.1:" + server.address().port + "/private", init));
});

test("Hono request with environment bindings", async () => {
  assert.equal((await hono.request("/private", {}, {})).status, 503);
  await exercise(init => hono.request("/private", init, { API_KEY: key }));
});

test("Cloudflare Worker rotation in workerd", async () => {
  const bundle = await build({
    entryPoints: ["tests/worker-example.mjs"], platform: "browser", format: "esm",
    bundle: true, write: false,
  });
  runWorker(bundle.outputFiles[0].text);
});
