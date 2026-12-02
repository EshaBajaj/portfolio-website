import { uploadPortfolioImage } from "../../../lib/portfolioApi";

/** Image types the portfolio API accepts (see server/index.js and api/media.js). */
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif";

// The live API (Vercel) accepts uploads up to 4 MB, so larger photos are shrunk first.
const MAX_UPLOAD_BYTES = 3.5 * 1024 * 1024;
const MAX_EDGE_PX = 2400;

async function shrink(file) {
  if (file.size <= MAX_UPLOAD_BYTES || !file.type.startsWith("image/") || file.type === "image/gif") return file;

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.86, 0.75, 0.6]) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    if (blob && blob.size <= MAX_UPLOAD_BYTES) return blob;
  }
  throw new Error("This image is too large to upload even after resizing. Try a smaller one.");
}

/** Uploads an image (or a PDF) to the portfolio API and returns its /media/... URL. */
export async function uploadMedia(file) {
  if (file.type === "application/pdf" && file.size > MAX_UPLOAD_BYTES) {
    throw new Error("PDFs must be under 3.5 MB. Export a smaller version, or paste a Google Drive link instead.");
  }
  return uploadPortfolioImage(await shrink(file));
}
