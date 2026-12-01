import { defaultData, handle, HttpError, json, readJson, requireAdmin, storage, validateData } from "./_lib.js";

export const GET = handle(async () => {
  const saved = await storage.readData();
  if (!saved) return json(200, { data: defaultData(), initialized: false, version: null });
  return json(200, { data: saved.data, initialized: true, version: saved.version });
});

export const PUT = handle(async (request) => {
  requireAdmin(request);
  const payload = await readJson(request);
  if (!validateData(payload)) throw new HttpError(400, "Portfolio data is invalid.");

  // A save based on an older version is refused (409) instead of overwriting newer data.
  const version = await storage.writeData(payload, request.headers.get("if-match") || undefined);
  return json(200, { ok: true, version });
});
