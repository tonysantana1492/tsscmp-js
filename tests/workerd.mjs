import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

/** @param {string} source */
export function runWorker(source) {
  const cwd = mkdtempSync(join(tmpdir(), "tsscmp-"));
  try {
    writeFileSync(join(cwd, "worker.js"), source);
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
}
