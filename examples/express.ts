import express, { type RequestHandler } from "express";
import { timingSafeCompare } from "tsscmp-js";

const maxKeyLength = 256;

function authenticateApiKey(expectedKey: string): RequestHandler {
  return async (request, response, next) => {
    const providedKey = request.get("X-API-Key");

    if (!providedKey || providedKey.length > maxKeyLength) {
      response.sendStatus(403);
      return;
    }

    const isAuthorized = await timingSafeCompare(
      providedKey,
      expectedKey,
    );

    if (!isAuthorized) {
      response.sendStatus(403);
      return;
    }

    next();
  };
}

export function createApp(expectedKey: string | undefined) {
  if (
    typeof expectedKey !== "string" ||
    !expectedKey ||
    expectedKey.length > maxKeyLength
  ) {
    throw new Error("Configure API_KEY");
  }

  const app = express();

  app.get(
    "/private",
    authenticateApiKey(expectedKey),
    (_request, response) => {
      response.sendStatus(204);
    },
  );

  return app;
}
