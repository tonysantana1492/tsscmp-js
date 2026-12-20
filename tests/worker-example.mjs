import worker from "../examples/worker.mjs";

export default {
  async test() {
    const keys = { API_KEY: "current", PREVIOUS_API_KEY: "old" };
    for (const [token, env, expected] of [
      [null, keys, 401], ["", keys, 401], ["wrong", keys, 401],
      ["x".repeat(257), keys, 401], ["current", keys, 204], ["old", keys, 204],
      ["old", { API_KEY: "current" }, 401], ["old", { PREVIOUS_API_KEY: "old" }, 503],
      ["current", { ...keys, PREVIOUS_API_KEY: "" }, 503],
    ]) {
      const headers = token === null ? {} : { "x-api-key": token };
      const response = await worker.fetch(new Request("https://example.test/", { headers }), env);
      if (response.status !== expected) throw Error("Unexpected Worker status " + response.status);
    }
  },
};
