import express from "express";
import { timingSafeCompareSync } from "tsscmp-js/node";

const maxKeyLength = 256;

export function createApp(expected) {
  if (
    typeof expected !== "string" ||
    !expected ||
    expected.length > maxKeyLength
  ) {
    throw new Error("Configure API_KEY");
  }

  const app = express();

  app.get("/private", (req, res) => {
    const token = req.get("x-api-key");

    if (!token || token.length > maxKeyLength) {
      return res.sendStatus(401);
    }

    const valid = timingSafeCompareSync(token, expected);

    return res.sendStatus(valid ? 204 : 401);
  });

  return app;
}
