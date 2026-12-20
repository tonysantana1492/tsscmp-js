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
2. Fetch each reviewed [Git commit](projects.json) recorded as the release's npm gitHead. Verify the package name, version and direct tsscmp dependency.
3. Run each full test directory, or test.js with should for basic-auth-connect, using a shared Mocha 12 runner on Node 22.24.0 and 24.22.1 Alpine. This runs unmodified test files with current locked tools. It does not recreate historical CI, lint or coverage jobs.
4. Repeat with the published tsscmp-js package mounted read-only at node_modules/tsscmp to simulate a direct alias. Check the resolved name, version, runtime and module load, then compare sorted test titles. Each run uses a fresh non-root container with networking disabled and loopback available for HTTP tests.
5. Fail if the suite is empty, differs between packages, skips tests or reports failures. Review any failure before refreshing Pages. The check command validates the committed table against the JSON without running external code.

The [workflow](../.github/workflows/migration.yml) reruns reviewed suites on changes to this directory on main or by manual dispatch. It compares results with the published snapshot and never commits changes. To publish a refresh, review and commit docs/migration.json and docs/index.html together.

## Add a project

Check the release metadata and upstream license, review the source and test files,
then add the pinned revision to projects.json. Include all required test tools
in the fixture and update its lockfile. Adapt the runner for other test layouts.
Never feed discovery results straight into the runner. Test your own supported
Node versions and installation path before proposing an upstream change.
