const [runner, file] = process.argv.slice(2);
const tests = [];
const failures = [];
function record(fullTitle, passed, error) {
  const test = { fullTitle };
  tests.push(test);
  if (!passed) {
    failures.push(test);
    console.error(fullTitle, error);
  }
}
function report() {
  console.log(
    JSON.stringify({
      tests,
      failures,
      stats: {
        passes: tests.length - failures.length,
        failures: failures.length,
        pending: 0,
      },
    }),
  );
  if (failures.length) process.exitCode = 1;
}
if (runner === "node") {
  const stream = require("node:test").run({
    files: ["node-test.cjs"],
    isolation: "none",
  });
  for (const event of ["test:pass", "test:fail"]) {
    stream.on(event, ({ name, details, skip, todo }) => {
      if (details.type !== "suite")
        record(
          name,
          event === "test:pass" && !skip && !todo,
          details.error,
        );
    });
  }
  stream.on("end", report);
  stream.resume();
} else if (runner === "jasmine") {
  const Jasmine = require("jasmine");
  const jasmine = new Jasmine();
  jasmine.clearReporters();
  jasmine.addReporter({
    specDone: (spec) =>
      record(
        spec.fullName,
        spec.status === "passed",
        spec.failedExpectations,
      ),
    jasmineDone: report,
  });
  require(`./${file}`);
  jasmine.execute();
} else {
  console.log = console.error;
  process.argv = [
    "node",
    "mocha",
    "--no-config",
    "--no-package",
    "--reporter",
    "json",
    "--exit",
    "--forbid-only",
    ...(file === "test.js" ? ["--require", "should"] : []),
    file,
  ];
  require("mocha/bin/mocha.js");
}
