import { usePortfolioData } from "../context/PortfolioDataContext";
import { resolveMediaUrl } from "../lib/portfolioApi";
import { sizeStyle } from "../lib/pageImages";
import "./PhotoGallery.css";

/**
 * Photos added in admin (Photos tab) for one page. Renders nothing when the page has none,
 * so each page decides only where the gallery sits and what wraps it.
 */
export default function PhotoGallery({ page, className = "" }) {
  const { photos = [] } = usePortfolioData();
  const items = photos.filter((p) => p.page === page);
  if (items.length === 0) return null;

  return (
    <div className={`photo-gallery ${items.length === 1 ? "photo-gallery--single" : ""} ${className}`}>
      {items.map((photo) => (
        <figure
          key={photo.id}
          className={`photo-gallery__item ${photo.width ? "photo-gallery__item--sized" : ""}`}
          style={sizeStyle(photo)}
        >
          <img src={resolveMediaUrl(photo.url)} alt={photo.alt || photo.caption || ""} loading="lazy" decoding="async" />
          {photo.caption && <figcaption>{photo.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}
