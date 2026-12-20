import { Hono } from "hono";
import { timingSafeCompare } from "tsscmp-js";

const app = new Hono();
const maxKeyLength = 256;

app.get("/private", async (context) => {
  const expectedKey = context.env?.API_KEY;

  if (
    typeof expectedKey !== "string" ||
    !expectedKey ||
    expectedKey.length > maxKeyLength
  ) {
    return context.text("Unavailable", 503);
  }

  const providedKey = context.req.header("x-api-key");

  if (!providedKey || providedKey.length > maxKeyLength) {
    return context.text("Unauthorized", 401);
  }

  const isAuthorized = await timingSafeCompare(
    providedKey,
    expectedKey,
  );

  if (!isAuthorized) {
    return context.text("Unauthorized", 401);
  }

  return context.body(null, 204);
});

export default app;
