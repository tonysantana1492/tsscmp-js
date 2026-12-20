# Migration compatibility

[Published matrix](https://tonysantana1492.github.io/tsscmp-js/#compatibility) · [Machine-readable results](../docs/migration.json)

These independent checks compare the published npm packages on the
same upstream tests. They do not imply endorsement, adoption or support
for every Node version in the upstream package's engines range.

## Find direct users

```sh
npm run --silent migration:discover
npm run --silent migration:discover -- keygrip koa-basic-auth @slack/bolt
```

The default command samples ten direct dependents from the
[deps.dev index](https://deps.dev/npm/tsscmp/1.0.6/dependents).
The sample endpoint is unofficial and may change. Passing names bypasses it.
Each JSON line describes the latest npm release. A null tsscmp field means
the current release has no direct runtime dependency. A missing Node range
does not establish Node 22 compatibility. Discovery only reads metadata.

## Reproduce

Use Linux, Node 22.19+ or 24, npm, Docker, curl and tar. Docker must
be able to mount the working directory and temporary directories.

```sh
npm run migration:test
npm run migration:check
```

1. Install the separate [fixture](fixture/package.json) from its lockfile with lifecycle scripts disabled.
2. Fetch each [reviewed revision](projects.json) from npm gitHead or a release tag (Slack packages). Verify the name, version and direct dependency.
3. Run the [listed scopes](suites.json) on Node 22.24.0 and 24.22.1 Alpine. Each run uses a fresh non-root Docker container with external networking disabled. The source and fixture are mounted read-only.
4. Repeat with the published tsscmp-js package mounted at node_modules/tsscmp to simulate an alias. Resolve the public package entry, verify the runtime and package version, and count calls through a transparent proxy. Each run must invoke the comparator. Individual tests may exercise unrelated behavior.
5. Compare sorted test titles between packages. Empty suites, skips, differences or failures block a successful refresh. The check command compares the table to the committed JSON offline.

## Coverage

The ten packages come from nine repositories. Two Slack packages share a monorepo. Mocha runs the test directories for keygrip, koa-basic-auth, csrf and lusca, test.js with should for basic-auth-connect, and the HTTP handler specs for the two Slack SDK packages. Jasmine runs Claudia’s Facebook setup spec and the historical @dr.pogodin/csurf middleware file. The latter originally used Jest. Node’s test runner executes the Bolt request verification spec.

We transpile TypeScript to CommonJS in memory without type checking. These results cover the linked runtime tests only. They do not establish install compatibility, build success, historical CI parity or suitability for older Node releases. @dr.pogodin/csurf 1.18.2 no longer uses tsscmp.

### Bolt type check

In a separate check of [verify-request.ts](https://github.com/slackapi/bolt-js/blob/177d9df50445ddb731d54eb0b3d75c369fc745d3/src/receivers/verify-request.ts), the original dependency passed with [Bolt’s CommonJS and node resolution settings](https://github.com/slackapi/bolt-js/blob/177d9df50445ddb731d54eb0b3d75c369fc745d3/tsconfig.json). The alias produced TS2349 at line 66. NodeNext resolved the callable declaration for that file. Bolt 5.2.1 also supports Node 20, below the alias minimum. Version 2.0.1 passes the complete Bolt build with its original TypeScript settings. The Node.js minimum still matters for upstream adoption.

To reproduce in an empty directory, save the linked file as verify-request.ts and run the commands separately. The second compiler invocation reproduces the 2.0.0 failure. The last invocation verifies the 2.0.1 fix.

```sh
npm install --ignore-scripts typescript@5.9.3 @slack/logger@5.0.0 @types/node@20.19.0 @types/tsscmp@1.0.2 tsscmp@1.0.6
npx tsc --strict --module commonjs --moduleResolution node --esModuleInterop --target es2022 --noEmit verify-request.ts
npm install --ignore-scripts tsscmp@npm:tsscmp-js@2.0.0
npx tsc --strict --module commonjs --moduleResolution node --esModuleInterop --target es2022 --noEmit verify-request.ts
npm install --ignore-scripts tsscmp@npm:tsscmp-js@2.0.1
npx tsc --strict --module commonjs --moduleResolution node --esModuleInterop --target es2022 --noEmit verify-request.ts
```

The [workflow](../.github/workflows/migration.yml) reruns reviewed suites on changes to this directory on main or by manual dispatch. It compares results with the published snapshot and never commits changes. To publish a refresh, review and commit docs/migration.json and docs/index.html together.

## Add a project

Check the release metadata and upstream license, review the source and test files,
then add the pinned revision to projects.json. Include all required test tools
in the fixture and update its lockfile. Adapt the runner for other test layouts.
Never feed discovery results straight into the runner. Test your own supported
Node versions and installation path before proposing an upstream change.

## Test an unpublished archive

From the repository root, run `npm pack --pack-destination release` and
`node migration/run.mjs --candidate`. This tests the local archive against
the same baseline and writes a separate versioned report under release/.
The public matrix stays pinned to the published fixture. See the
[2.0.1 candidate checks](../release/2.0.1.md) for the Bolt fix.
