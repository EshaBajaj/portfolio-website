import { handle, HttpError, isCorrectPassword, json, readJson, requireSameOrigin, sessionCookie } from "../_lib.js";

export const POST = handle(async (request) => {
  requireSameOrigin(request);
  const body = await readJson(request);
  if (!isCorrectPassword(body.password)) {
    // Slow down guessing; functions don't share memory, so there's no per-IP counter.
    await new Promise((resolve) => setTimeout(resolve, 800));
    throw new HttpError(401, "Invalid passkey.");
  }
  return json(200, { authenticated: true }, { "Set-Cookie": sessionCookie(true) });
});
