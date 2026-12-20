import { timingSafeCompareAny } from "tsscmp-js";

const maxKeyLength = 256;

function hasValidKeyFormat(key) {
  return (
    typeof key === "string" &&
    key.length > 0 &&
    key.length <= maxKeyLength
  );
}

export default {
  async fetch(request, environment) {
    const activeKeys = [environment.API_KEY];

    if (environment.PREVIOUS_API_KEY !== undefined) {
      activeKeys.push(environment.PREVIOUS_API_KEY);
    }

    if (!activeKeys.every(hasValidKeyFormat)) {
      return new Response("Unavailable", { status: 503 });
    }

    const providedKey = request.headers.get("x-api-key");

    if (!hasValidKeyFormat(providedKey)) {
      return new Response("Unauthorized", { status: 401 });
    }

    const isAuthorized = await timingSafeCompareAny(
      providedKey,
      activeKeys,
    );

    return isAuthorized
      ? new Response(null, { status: 204 })
      : new Response("Unauthorized", { status: 401 });
  },
};
