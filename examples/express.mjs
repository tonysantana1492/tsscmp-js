import express from "express";
import { timingSafeCompareSync } from "tsscmp-js/node";

const maxKeyLength = 256;

export function createApp(expectedKey) {
  if (
    typeof expectedKey !== "string" ||
    !expectedKey ||
    expectedKey.length > maxKeyLength
  ) {
    throw new Error("Configure API_KEY");
  }

  const app = express();

  app.get("/private", (request, response) => {
    const providedKey = request.get("x-api-key");

    if (!providedKey || providedKey.length > maxKeyLength) {
      return response.sendStatus(401);
    }

    const isAuthorized = timingSafeCompareSync(
      providedKey,
      expectedKey,
    );

    return response.sendStatus(isAuthorized ? 204 : 401);
  });

  return app;
}
