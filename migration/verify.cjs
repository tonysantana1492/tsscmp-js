const assert = require("node:assert/strict");
const pkg = require("/app/node_modules/tsscmp/package.json");
assert.equal(process.versions.node, process.env.TEST_NODE);
assert.equal(
  `${pkg.name}@${pkg.version}`,
  process.env.TEST_PACKAGE,
);
const entry = require.resolve("/app/node_modules/tsscmp");
process.on("exit", () => {
  assert.ok(require.cache[entry], "Suite did not load tsscmp");
});
