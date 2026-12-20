import { build } from "esbuild";
import { chromium, firefox, webkit } from "playwright";
import { EdgeVM } from "@edge-runtime/vm";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";
import test from "node:test";

const { outputFiles } = await build({
  entryPoints: ["tests/checks.mjs"], bundle: true, write: false,
  platform: "browser", format: "iife", globalName: "suite",
});
const source = outputFiles[0].text;
const browsers = { chromium, firefox, webkit };
if (process.env.EDGE_PATH) browsers.msedge = chromium;
for (const [name, engine] of Object.entries(browsers)) {
  test(name, async () => {
    const browser = await engine.launch({
      executablePath: name === "msedge" ? process.env.EDGE_PATH :
        name === "webkit" ? process.env.WEBKIT_PATH : undefined,
    });
    try {
      console.log(name, browser.version());
      const page = await browser.newPage();
      await page.route("https://localhost/**", route => route.fulfill({
        contentType: "text/html", body: "<title>Tests</title>",
      }));
      await page.goto("https://localhost/");
      await page.addScriptTag({ content: source });
      assert.equal(await page.evaluate(() => window.suite.check()), "passed");
    } finally {
      await browser.close();
    }
  });
}
test("Vercel Edge VM", async () => {
  assert.equal(await new EdgeVM().evaluate(source + "\nsuite.check()"), "passed");
});
test("Cloudflare workerd", () => {
  const cwd = mkdtempSync(join(tmpdir(), "tsscmp-"));
  try {
    writeFileSync(join(cwd, "worker.js"), source + "\nexport default { async test() { await suite.check(); } };");
    writeFileSync(join(cwd, "test.capnp"), `
      using Workerd = import "/workerd/workerd.capnp";
      const config :Workerd.Config = (services = [(name = "suite", worker = (
        compatibilityDate = "2025-10-01",
        modules = [(name = "worker", esModule = embed "worker.js")]
      ))]);`);
    execFileSync(resolve("node_modules/.bin/workerd"), ["test", "test.capnp"], {
      cwd, env: { ...process.env, PWD: cwd }, stdio: "inherit", timeout: 20000,
    });
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
