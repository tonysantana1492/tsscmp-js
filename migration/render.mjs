import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import report from "../docs/migration.json" with { type: "json" };
import projects from "./projects.json" with { type: "json" };

import suites from "./suites.json" with { type: "json" };

const { date, results } = report;
const nodes = ["22.24.0", "24.22.1"];
assert.deepEqual(
  Object.keys(suites).sort(),
  projects.map((p) => p.name).sort(),
);
assert.equal(results.length, projects.length * nodes.length);
assert.match(date, /^\d{4}-\d{2}-\d{2}$/);

function score(result, total, pkg) {
  assert.equal(result.package, pkg);
  const { passed, failed, skipped } = result;
  assert.ok(
    [passed, failed, skipped].every(
      (n) => Number.isInteger(n) && n >= 0,
    ),
  );
  assert.equal(passed + failed + skipped, total);
  const ok = passed === total;
  return `<td><img src="./icons/${ok ? "yes" : "no"}.svg" width="20" height="20" alt="${ok ? "All passed" : "Incomplete"}"> ${passed}/${total}</td>`;
}

const rows = projects.flatMap((project) => {
  const { repo, commit, name, version } = project;
  assert.match(repo, /^[\w.-]+\/[\w.-]+$/);
  assert.match(commit, /^[a-f0-9]{40}$/);
  assert.match(name, /^(?:@[a-z0-9.-]+\/)?[a-z0-9][a-z0-9-]*$/);
  const { label, file, folder } = suites[name];
  assert.match(label, /^[a-zA-Z .·]+$/);
  const path = [folder, file ?? "test"].filter(Boolean).join("/");
  assert.match(path, /^[a-zA-Z0-9_./-]+$/);
  const url = `https://github.com/${repo}/${file ? "blob" : "tree"}/${commit}`;
  assert.match(version, /^\d+\.\d+\.\d+$/);
  return nodes
    .map((node, i) => {
      const row = results.find(
        (r) => r.name === name && r.node === node,
      );
      for (const key of Object.keys(project))
        assert.equal(row[key], project[key]);
      const { total, baseline, alias } = row;
      assert.ok(total > 0);
      const link = `<th scope="rowgroup" rowspan="2"><a href="${url}/${path}">${name} ↗</a><br><small>v${version} · ${label}</small></th>`;
      return `<tr>${i === 0 ? link : ""}<th scope="row">${node}</th>${score(baseline, total, "tsscmp@1.0.6")}${score(alias, total, "tsscmp-js@2.0.0")}</tr>`;
    })
    .join("\n");
});
const block = `<!-- migration:start -->
<p class="note">${projects.length} packages · ${new Set(projects.map((p) => p.repo)).size} repositories · Tested ${date} (UTC) · Passed / total · Node.js on Alpine Linux</p>
<div class="scroll" role="region" aria-label="Migration results" tabindex="0">
<table><thead><tr><th>Package and test scope</th><th>Node.js</th><th>tsscmp 1.0.6</th><th>tsscmp-js 2.0.0</th></tr></thead>
${rows.map((pair) => `<tbody>${pair}</tbody>`).join("\n")}
</table></div>
<!-- migration:end -->`;
const file = new URL("../docs/index.html", import.meta.url);
const html = readFileSync(file, "utf8");
const marker =
  /<!-- migration:start -->[\s\S]*?<!-- migration:end -->/;
assert.match(html, marker);
const updated = html.replace(marker, block);
if (process.argv.includes("--check"))
  assert.ok(updated === html, "Refresh migration table");
else writeFileSync(file, updated);
