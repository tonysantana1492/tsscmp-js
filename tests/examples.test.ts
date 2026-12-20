import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { build } from "esbuild";
import type { ErrorRequestHandler } from "express";
import { createApp } from "../examples/express.ts";
import hono from "../examples/hono.ts";
import { runWorker } from "./workerd.mjs";

const key = "example-only";
const oversized = "x".repeat(257);

test("Express rejects invalid configuration before listening", () => {
  for (const invalid of [undefined, "", oversized]) {
    assert.throws(() => createApp(invalid), /API_KEY/);
  }
});

test("Express middleware protects the route over HTTP", async (context) => {
  const app = createApp(key);
  const handleError: ErrorRequestHandler = (
    _error,
    _request,
    response,
    _next,
  ) => {
    response.sendStatus(503);
  };
  app.use(handleError);
  const server = app.listen(0, "127.0.0.1");
  context.after(() => {
    server.close();
  });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const url = `http://127.0.0.1:${address.port}/private`;

  async function request(providedKey?: string) {
    const headers = new Headers();
    if (providedKey !== undefined)
      headers.set("X-API-Key", providedKey);
    const response = await fetch(url, { headers });
    await response.text();
    return response.status;
  }

  for (const rejected of [undefined, "", "wrong", oversized]) {
    assert.equal(await request(rejected), 403);
  }
  assert.equal(await request(key), 204);

  context.mock.method(crypto.subtle, "verify", async () => {
    throw new Error("Verification failed");
  });
  assert.equal(await request(key), 503);
});

test("Hono handles missing, malformed and invalid Bearer credentials", async () => {
  const cases: [string | null, number][] = [
    [null, 401],
    ["Basic other", 400],
    ["Bearer bad token", 400],
    ["Bearer wrong", 401],
    [`Bearer ${oversized}`, 401],
    [`Bearer ${key}`, 204],
    [`bearer ${key}`, 204],
  ];
  for (const [authorization, status] of cases) {
    const headers = new Headers();
    if (authorization) headers.set("Authorization", authorization);
    const response = await hono.request(
      "/private",
      { headers },
      { API_KEY: key },
    );
    assert.equal(response.status, status);
    if (status === 401)
      assert.match(
        response.headers.get("WWW-Authenticate") ?? "",
        /^Bearer /,
      );
  }
});

test("Hono denies access when the binding is missing or invalid", async () => {
  const headers = { Authorization: `Bearer ${key}` };
  for (const environment of [
    {},
    { API_KEY: "" },
    { API_KEY: oversized },
  ]) {
    const response = await hono.request(
      "/private",
      { headers },
      environment,
    );
    assert.equal(response.status, 401);
    assert.match(
      response.headers.get("WWW-Authenticate") ?? "",
      /^Bearer /,
    );
  }
});

test("Cloudflare Worker rotation in workerd", async () => {
  const bundle = await build({
    entryPoints: ["tests/worker-example.ts"],
    platform: "browser",
    format: "esm",
    bundle: true,
    write: false,
  });
  const output = bundle.outputFiles[0];
  assert.ok(output);
  runWorker(output.text);
});
