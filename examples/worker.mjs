import { timingSafeCompareAny } from "tsscmp-js";

const maxKeyLength = 256;

function isValidKey(key) {
  return (
    typeof key === "string" &&
    key.length > 0 &&
    key.length <= maxKeyLength
  );
}

export default {
  async fetch(request, env) {
    const keys = [env.API_KEY];

    if (env.PREVIOUS_API_KEY !== undefined) {
      keys.push(env.PREVIOUS_API_KEY);
    }

    if (!keys.every(isValidKey)) {
      return new Response("Unavailable", { status: 503 });
    }

    const token = request.headers.get("x-api-key");

    if (!isValidKey(token)) {
      return new Response("Unauthorized", { status: 401 });
    }

    const valid = await timingSafeCompareAny(token, keys);

    return valid
      ? new Response(null, { status: 204 })
      : new Response("Unauthorized", { status: 401 });
  },
};
