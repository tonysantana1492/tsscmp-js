import worker from "../examples/worker.ts";

type Bindings = Parameters<typeof worker.fetch>[1];

export default {
  async test() {
    const keys = { API_KEY: "current", PREVIOUS_API_KEY: "old" };
    const oversized = "x".repeat(257);
    const cases: [string | null, Bindings, number][] = [
      [null, keys, 403],
      ["", keys, 403],
      ["wrong", keys, 403],
      [oversized, keys, 403],
      ["current", keys, 204],
      ["old", keys, 204],
      ["old", { API_KEY: "current" }, 403],
      ["old", { PREVIOUS_API_KEY: "old" }, 503],
      ["current", { ...keys, PREVIOUS_API_KEY: "" }, 503],
      ["current", { ...keys, PREVIOUS_API_KEY: oversized }, 503],
      [oversized, { API_KEY: oversized }, 503],
      ["current", { API_KEY: "current" }, 204],
    ];
    for (const [token, environment, expected] of cases) {
      const headers = new Headers();
      if (token !== null) headers.set("X-API-Key", token);
      const request = new Request("https://example.test/", {
        headers,
      });
      const response = await worker.fetch(request, environment);
      if (response.status !== expected)
        throw Error(
          `Expected ${expected}, received ${response.status}`,
        );
    }
  },
};
