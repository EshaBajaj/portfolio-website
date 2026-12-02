import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import { handle, HttpError, IMAGE_EXTENSIONS, json, MAX_IMAGE_BYTES, requireAdmin, storage } from "./_lib.js";

/** Upload: raw image (or résumé PDF) bytes in, { url: "/media/<uuid>.<ext>" } out. */
export const POST = handle(async (request) => {
  requireAdmin(request);
  const contentType = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const extension = IMAGE_EXTENSIONS.get(contentType);
  if (!extension) throw new HttpError(415, "Upload a JPEG, PNG, WebP, GIF or AVIF image, or a PDF.");

  const bytes = Buffer.from(await request.arrayBuffer());
  if (!bytes.length) throw new HttpError(400, "The file is empty.");
  if (bytes.length > MAX_IMAGE_BYTES) throw new HttpError(413, "Files must be 4 MB or smaller.");
  if (extension === "pdf" && bytes.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new HttpError(415, "That file isn't a valid PDF.");
  }

  const filename = `${randomUUID()}.${extension}`;
  await storage.writeImage(`media/${filename}`, bytes, contentType);
  return json(201, { url: `/media/${filename}` });
});

/** Serve: /media/<file> is rewritten here (see vercel.json). Files never change, so cache forever. */
export const GET = handle(async (request) => {
  const name = new URL(request.url).searchParams.get("name") || "";
  if (!/^[a-f0-9-]+\.(?:jpg|png|webp|gif|avif|pdf)$/.test(name)) throw new HttpError(404, "File not found.");

  const file = await storage.readImage(`media/${name}`);
  if (!file) throw new HttpError(404, "File not found.");
  return new Response(file.stream, {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      ...(name.endsWith(".pdf") ? { "Content-Disposition": 'inline; filename="Esha-Bajaj-Resume.pdf"' } : {}),
    },
  });
});
