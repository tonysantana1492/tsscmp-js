import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import projects from "./projects.json" with { type: "json" };

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const root = mkdtempSync(join(tmpdir(), "migration-"));
const versions = ["22.24.0", "24.22.1"];
const results = [];
const modules = join(process.cwd(), "fixture/node_modules");
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const exec = (cmd, args) =>
  execFileSync(cmd, args, { timeout: 120000, encoding: "utf8" });

function checkout({ name, repo, commit, version }) {
  assert.match(name, /^[a-z0-9][a-z0-9-]*$/);
  assert.match(repo, /^[\w.-]+\/[\w.-]+$/);
  assert.match(commit, /^[a-f0-9]{40}$/);
  const dir = join(root, name);
  mkdirSync(dir);
  const archive = join(root, `${name}.tgz`);
  exec("curl", [
    "-fsSL",
    "--retry",
    "2",
    "-o",
    archive,
    `https://codeload.github.com/${repo}/tar.gz/${commit}`,
  ]);
  exec("tar", ["-xzf", archive, "--strip-components=1", "-C", dir]);
  mkdirSync(`${dir}/node_modules`);
  const pkg = read(`${dir}/package.json`);
  assert.equal(pkg.name, name);
  assert.equal(pkg.version, version);
  assert.ok(pkg.dependencies.tsscmp);
  return dir;
}

function suite(dir, node, variant) {
  const pkg = read(`${modules}/${variant}/package.json`);
  const args = [
    "run",
    "--rm",
    "--network=none",
    "--read-only",
    "--cap-drop=ALL",
    "--security-opt=no-new-privileges",
    "--user=node",
    "--pids-limit=64",
    "--memory=512m",
    "-e",
    "NODE_ENV=test",
    "-v",
    `${dir}:/app:ro`,
    "-v",
    `${modules}:/app/node_modules:ro`,
    "-w",
    "/app",
  ];
  if (variant === "candidate")
    args.push(
      "-v",
      `${modules}/candidate:/app/node_modules/tsscmp:ro`,
    );
  const connect = dir.endsWith("/basic-auth-connect");
  args.push(
    "-v",
    `${join(process.cwd(), "verify.cjs")}:/verify.cjs:ro`,
    "-e",
    `TEST_NODE=${node}`,
    "-e",
    `TEST_PACKAGE=${pkg.name}@${pkg.version}`,
    `node:${node}-alpine`,
    "node",
    "--require",
    "/verify.cjs",
    "node_modules/mocha/bin/mocha.js",
    "--reporter",
    "json",
    "--exit",
    "--forbid-only",
    ...(connect ? ["--require", "should", "test.js"] : ["test"]),
  );
  const run = spawnSync("docker", args, {
    encoding: "utf8",
    timeout: 60000,
  });
  if (run.error) throw run.error;
  if (!run.stdout) throw Error(run.stderr);
  const { stats, tests, failures } = JSON.parse(run.stdout);
  if (run.status !== 0 && !failures.length) throw Error(run.stderr);
  if (failures.length)
    console.error(failures.map((t) => t.fullTitle));
  assert.ok(tests.length > 0);
  return {
    package: `${pkg.name}@${pkg.version}`,
    passed: stats.passes,
    failed: stats.failures,
    skipped: stats.pending,
    tests: tests.map((t) => t.fullTitle).sort(),
  };
}

try {
  exec("npm", [
    "ci",
    "--prefix",
    "fixture",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
  ]);
  for (const project of projects) {
    const dir = checkout(project);
    for (const node of versions) {
      const original = suite(dir, node, "tsscmp");
      const candidate = suite(dir, node, "candidate");
      assert.deepEqual(original.tests, candidate.tests);
      const { tests, ...baseline } = original;
      const { tests: _, ...alias } = candidate;
      console.log(
        project.name,
        node,
        baseline.passed,
        alias.passed,
        "of",
        tests.length,
      );
      results.push({
        ...project,
        node,
        total: tests.length,
        baseline,
        alias,
      });
      if (
        baseline.passed !== tests.length ||
        alias.passed !== tests.length
      )
        process.exitCode = 1;
    }
  }
  writeFileSync(
    "../docs/migration.json",
    `${JSON.stringify(
      { date: new Date().toISOString().slice(0, 10), results },
      null,
      2,
    )}\n`,
  );
} finally {
  rmSync(root, { recursive: true, force: true });
}
