import { uploadPortfolioImage } from "../../../lib/portfolioApi";

/** Image types the portfolio API accepts (see server/index.js). */
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif";

/** Uploads an image to the portfolio API and returns its /media/... URL. */
export function uploadMedia(file) {
  return uploadPortfolioImage(file);
}
