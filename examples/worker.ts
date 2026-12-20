import { timingSafeCompareAny } from "tsscmp-js";

type Bindings = {
  API_KEY?: string;
  PREVIOUS_API_KEY?: string;
};

function hasValidLength(key: unknown): key is string {
  return (
    typeof key === "string" && key.length > 0 && key.length <= 256
  );
}

export default {
  async fetch(request: Request, environment: Bindings) {
    const keys = [environment.API_KEY];

    if (environment.PREVIOUS_API_KEY !== undefined) {
      keys.push(environment.PREVIOUS_API_KEY);
    }

    if (!keys.every(hasValidLength)) {
      return new Response("Unavailable", { status: 503 });
    }

    const providedKey = request.headers.get("X-API-Key");

    if (!hasValidLength(providedKey)) {
      return new Response("Forbidden", { status: 403 });
    }

    const isAuthorized = await timingSafeCompareAny(
      providedKey,
      keys,
    );

    return isAuthorized
      ? new Response(null, { status: 204 })
      : new Response("Forbidden", { status: 403 });
  },
} satisfies ExportedHandler<Bindings>;
