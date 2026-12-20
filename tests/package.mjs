// Exercise a real npm alias offline using a loopback-only registry and a fresh cache.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import pkg from "../package.json" with { type: "json" };

const run = promisify(execFile);
const require = createRequire(import.meta.url);
const cwd = mkdtempSync(join(tmpdir(), "tsscmp-alias-"));
const npm = process.env.npm_execpath;
assert.ok(npm, "Run through npm run test:package");
const node = (args) => run(process.execPath, args, { cwd, timeout: 60000 });
const registry = createServer();
try {
  const { stdout } = await run(process.execPath, [npm, "pack", "--ignore-scripts", "--json", "--pack-destination", cwd]);
  const [pack] = JSON.parse(stdout);
  const tar = readFileSync(join(cwd, pack.filename));
  const integrity = "sha512-" + createHash("sha512").update(tar).digest("base64");
  assert.equal(integrity, pack.integrity);
  registry.listen(0, "127.0.0.1");
  await once(registry, "listening");
  const url = "http://127.0.0.1:" + registry.address().port;
  const { name, version } = pkg;
  registry.on("request", (req, res) => {
    if (req.url === "/package.tgz") return res.end(tar);
    if (req.url !== "/" + name) return res.writeHead(404).end();
    const dist = { tarball: url + "/package.tgz", integrity };
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ name, "dist-tags": { latest: version },
      versions: { [version]: { name, version, dist } } }));
  });

  writeFileSync(join(cwd, "package.json"), JSON.stringify({
    private: true, dependencies: { tsscmp: pkg.devDependencies.tsscmp },
  }));
  await node([npm, "install", "tsscmp@npm:tsscmp-js@2", "--registry=" + url,
    "--cache=./cache", "--no-audit", "--no-fund", "--ignore-scripts", "--fetch-retries=0"]);
  const manifest = JSON.parse(readFileSync(join(cwd, "node_modules/tsscmp/package.json")));
  assert.equal(manifest.name, name);
  assert.equal(manifest.version, version);

  // Only redirect the upstream suite's relative implementation import.
  const upstream = join(dirname(require.resolve("tsscmp/package.json")), "test/unit/index.js");
  const suite = readFileSync(upstream, "utf8");
  assert.ok(suite.includes("require('../../lib/index')"));
  writeFileSync(join(cwd, "upstream.cjs"), suite.replace("require('../../lib/index')", "require('tsscmp')"));
  console.log((await node(["upstream.cjs"])).stdout.trim());
  await node(["--input-type=module", "-e", `
    import compare, { timingSafeCompare, timingSafeCompareAny } from "tsscmp";
    import { timingSafeCompareSync } from "tsscmp/node";
    import assert from "node:assert/strict";
    assert.equal(compare("a","b"), false);
    assert.equal(await timingSafeCompare("a","a"), true);
    assert.equal(await timingSafeCompareAny("b",["a","b"]), true);
    assert.equal(timingSafeCompareSync("a","b"), false);
  `]);
  writeFileSync(join(cwd, "consumer.cts"), `
    import compare = require("tsscmp");
    const result: boolean = compare("a", "b");
    const asyncResult: Promise<boolean> = compare.timingSafeCompare("a","b");
  `);
  writeFileSync(join(cwd, "consumer.mts"), `
    import compare, { timingSafeCompareAny } from "tsscmp";
    const result: boolean = compare("a","b");
    const asyncResult: Promise<boolean> = timingSafeCompareAny("a", ["b"]);
  `);
  await node([require.resolve("typescript/bin/tsc"), "--strict", "--noEmit", "--module", "NodeNext",
    "--target", "ES2022", "consumer.cts", "consumer.mts"]);
  // Bolt 5.2.1 uses CommonJS with legacy Node resolution, which ignores exports.
  writeFileSync(join(cwd, "bolt.ts"), `
    import tsscmp, { timingSafeCompare, timingSafeCompareAny } from "tsscmp";
    const valid: boolean = tsscmp("expected", "received");
    const single: Promise<boolean> = timingSafeCompare("a", "b");
    const many: Promise<boolean> = timingSafeCompareAny("a", ["a", "b"]);
    // @ts-expect-error named APIs must keep rejecting mixed input types
    timingSafeCompare("a", new Uint8Array());
    // @ts-expect-error the legacy comparator must stay synchronous
    const invalid: Promise<boolean> = tsscmp("a", "b");
  `);
  await node([require.resolve("typescript/bin/tsc"), "--strict", "--noEmit", "--module", "commonjs",
    "--moduleResolution", "node", "--esModuleInterop", "--target", "ES2022", "bolt.ts"]);
  console.log("Verified npm alias, upstream tests, ESM, CommonJS and TypeScript", integrity);
} finally {
  registry.close();
  rmSync(cwd, { recursive: true, force: true });
}
