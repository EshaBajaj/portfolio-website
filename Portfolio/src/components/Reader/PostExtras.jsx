import { resolveMediaUrl } from "../../lib/portfolioApi";

/** Optional gallery + link list shown under a post; renders nothing when both are empty. */
export default function PostExtras({ gallery = [], links = [], className = "" }) {
  const images = gallery.filter(Boolean);
  const linkRows = links.filter((l) => l && l.url);
  if (images.length === 0 && linkRows.length === 0) return null;

  return (
    <div className={`post-extras ${className}`}>
      {images.length > 0 && (
        <section className="post-extras__gallery" aria-label="Gallery">
          {images.map((src, i) => (
            <a key={src + i} href={resolveMediaUrl(src)} target="_blank" rel="noreferrer">
              <img src={resolveMediaUrl(src)} alt="" loading="lazy" />
            </a>
          ))}
        </section>
      )}

      {linkRows.length > 0 && (
        <section className="post-extras__links" aria-label="Links">
          <h2 className="post-extras__heading">Links</h2>
          <ul>
            {linkRows.map((l, i) => (
              <li key={l.url + i}>
                <a href={l.url} target="_blank" rel="noreferrer">
                  {(l.label || l.url).replace(/[\s↗]+$/u, "")} <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
