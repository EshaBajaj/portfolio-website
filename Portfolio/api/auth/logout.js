import { handle, json, requireSameOrigin, sessionCookie } from "../_lib.js";

export const POST = handle(async (request) => {
  requireSameOrigin(request);
  return json(200, { authenticated: false }, { "Set-Cookie": sessionCookie(false) });
});
