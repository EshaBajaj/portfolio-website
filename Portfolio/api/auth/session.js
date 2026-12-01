import { handle, isSignedIn, json } from "../_lib.js";

export const GET = handle(async (request) => json(200, { authenticated: isSignedIn(request) }));
