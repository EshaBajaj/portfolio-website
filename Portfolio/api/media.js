import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import { handle, HttpError, IMAGE_EXTENSIONS, json, MAX_IMAGE_BYTES, requireAdmin, storage } from "./_lib.js";

/** Upload: raw image bytes in, { url: "/media/<uuid>.<ext>" } out. */
export const POST = handle(async (request) => {
  requireAdmin(request);
  const contentType = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const extension = IMAGE_EXTENSIONS.get(contentType);
  if (!extension) throw new HttpError(415, "Upload a JPEG, PNG, WebP, GIF or AVIF image.");

  const bytes = Buffer.from(await request.arrayBuffer());
  if (!bytes.length) throw new HttpError(400, "The image is empty.");
  if (bytes.length > MAX_IMAGE_BYTES) throw new HttpError(413, "Images must be 4 MB or smaller.");

  const filename = `${randomUUID()}.${extension}`;
  await storage.writeImage(`media/${filename}`, bytes, contentType);
  return json(201, { url: `/media/${filename}` });
});

/** Serve: /media/<file> is rewritten here (see vercel.json). Files never change, so cache forever. */
export const GET = handle(async (request) => {
  const name = new URL(request.url).searchParams.get("name") || "";
  if (!/^[a-f0-9-]+\.(?:jpg|png|webp|gif|avif)$/.test(name)) throw new HttpError(404, "Image not found.");

  const image = await storage.readImage(`media/${name}`);
  if (!image) throw new HttpError(404, "Image not found.");
  return new Response(image.stream, {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
