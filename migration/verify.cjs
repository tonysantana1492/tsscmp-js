const assert = require("node:assert/strict");
const pkg = require("/app/node_modules/tsscmp/package.json");
assert.equal(process.versions.node, process.env.TEST_NODE);
assert.equal(
  `${pkg.name}@${pkg.version}`,
  process.env.TEST_PACKAGE,
);
const entry = require.resolve("tsscmp", { paths: ["/app"] });
// Transpile the upstream TypeScript in memory for CommonJS test runners.
const ts = require("/app/node_modules/typescript");
require.extensions[".ts"] = (mod, filename) => {
  const source = require("node:fs").readFileSync(filename, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  mod._compile(outputText, filename);
};

// Count direct calls without retaining or printing any arguments.
const original = require(entry);
let calls = 0;
require.cache[entry].exports = new Proxy(original, {
  apply(target, receiver, args) {
    calls++;
    return Reflect.apply(target, receiver, args);
  },
});
process.on("exit", () => {
  assert.ok(calls > 0, "No comparator calls in this suite");
});
