import { json } from "./_lib.js";

export function GET() {
  return json(200, { ok: true });
}
