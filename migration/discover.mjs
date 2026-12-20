// Discovery never downloads or executes package code.
async function metadata(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error(`${response.status} ${url}`);
  return response.json();
}
const names = process.argv.slice(2);
if (!names.length) {
  const { directSample } = await metadata(
    "https://deps.dev/_/s/npm/p/tsscmp/v/1.0.6/dependents",
  );
  names.push(
    ...directSample.slice(0, 10).map((item) => item.package.name),
  );
}
for (const name of new Set(names)) {
  try {
    const pkg = await metadata(
      "https://registry.npmjs.org/" +
        encodeURIComponent(name) +
        "/latest",
    );
    console.log(
      JSON.stringify({
        name: pkg.name,
        version: pkg.version,
        tsscmp: pkg.dependencies?.tsscmp ?? null,
        node: pkg.engines?.node ?? null,
        repository: pkg.repository?.url,
        commit: pkg.gitHead,
      }),
    );
  } catch (error) {
    console.error(name, error.message);
    process.exitCode = 1;
  }
}
