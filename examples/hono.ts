import { Hono } from "hono";
import { bearerAuth } from "hono/bearer-auth";
import { timingSafeCompare } from "tsscmp-js";

type AppEnvironment = {
  Bindings: { API_KEY?: string };
};

const app = new Hono<AppEnvironment>();
const maxKeyLength = 256;

const authenticate = bearerAuth<AppEnvironment>({
  realm: "private",
  verifyToken: async (providedKey, context) => {
    const expectedKey = context.env?.API_KEY;

    if (
      typeof expectedKey !== "string" ||
      !expectedKey ||
      expectedKey.length > maxKeyLength ||
      providedKey.length > maxKeyLength
    ) {
      return false;
    }

    return timingSafeCompare(providedKey, expectedKey);
  },
});

app.get("/private", authenticate, (context) => {
  return context.body(null, 204);
});

export default app;
