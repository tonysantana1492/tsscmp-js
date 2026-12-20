import express from "express";
import { timingSafeCompareSync } from "tsscmp-js/node";

export function createApp(expected) {
  if (typeof expected !== "string" || !expected || expected.length > 256) {
    throw new Error("Configure API_KEY");
  }
  const app = express();
  app.get("/private", (req, res) => {
    const token = req.get("x-api-key");
    if (!token || token.length > 256 || !timingSafeCompareSync(token, expected)) {
      return res.sendStatus(401);
    }
    return res.sendStatus(204);
  });
  return app;
}
