import { Hono } from "hono";
import { timingSafeCompare } from "tsscmp-js";

const app = new Hono();
const maxKeyLength = 256;

app.get("/private", async (c) => {
  const expected = c.env?.API_KEY;

  if (
    typeof expected !== "string" ||
    !expected ||
    expected.length > maxKeyLength
  ) {
    return c.text("Unavailable", 503);
  }

  const token = c.req.header("x-api-key");

  if (!token || token.length > maxKeyLength) {
    return c.text("Unauthorized", 401);
  }

  const valid = await timingSafeCompare(token, expected);

  if (!valid) {
    return c.text("Unauthorized", 401);
  }

  return c.body(null, 204);
});

export default app;
