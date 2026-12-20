import { Hono } from "hono";
import { timingSafeCompare } from "tsscmp-js";

const app = new Hono();
app.get("/private", async c => {
  const expected = c.env?.API_KEY;
  if (typeof expected !== "string" || !expected || expected.length > 256) {
    return c.text("Unavailable", 503);
  }
  const token = c.req.header("x-api-key");
  if (!token || token.length > 256 || !await timingSafeCompare(token, expected)) {
    return c.text("Unauthorized", 401);
  }
  return c.body(null, 204);
});
export default app;
