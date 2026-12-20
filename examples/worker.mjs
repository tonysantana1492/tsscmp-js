import { timingSafeCompareAny } from "tsscmp-js";

export default {
  async fetch(request, env) {
    const keys = [env.API_KEY];
    if (env.PREVIOUS_API_KEY !== undefined) keys.push(env.PREVIOUS_API_KEY);
    if (keys.some(key => typeof key !== "string" || !key || key.length > 256)) {
      return new Response("Unavailable", { status: 503 });
    }
    const token = request.headers.get("x-api-key");
    if (!token || token.length > 256 || !await timingSafeCompareAny(token, keys)) {
      return new Response("Unauthorized", { status: 401 });
    }
    return new Response(null, { status: 204 });
  },
};
