import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../../../lib/portfolioApi";
import { colorsForList } from "../blogColors";
import "./BlogTileGrid.css";

const PAGE_SIZE = 4;

export default function BlogTileGrid({ articles = [] }) {
  const [page, setPage] = useState(0);

  const pageCount = Math.ceil(articles.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const pageArticles = useMemo(
    () => articles.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE),
    [articles, currentPage]
  );

  if (articles.length === 0) {
    return <p className="section-copy centered-status">No articles found.</p>;
  }

  const colors = colorsForList(pageArticles);

  return (
    <div className="blog-slider" aria-label="Published writings">
      <div className="blog-tiles" aria-live="polite">
        {pageArticles.map((post, i) => {
          const c = colors[i];
          const cover = post.coverImage || post.image_url;
          const number = String(currentPage * PAGE_SIZE + i + 1).padStart(2, "0");
          return (
            <Link
              key={post.id}
              to={`/writer/${post.slug || post.id}`}
              state={{ color: c.name }}
              className="blog-tile"
              style={{ "--tile-bg": c.bg, "--tile-ink": c.ink }}
            >
              <span className="blog-tile__frame">
                {cover ? (
                  <img src={resolveMediaUrl(cover)} alt="" loading="lazy" />
                ) : (
                  <span className="blog-tile__big-title">{post.title}</span>
                )}
              </span>
              <span className="blog-tile__no">No. {number}</span>
              <span className="blog-tile__title">{post.title}</span>
              <span className="blog-tile__eyebrow">{[post.type, post.date].filter(Boolean).join(" · ")}</span>
            </Link>
          );
        })}
      </div>

      {pageCount > 1 && (
        <nav className="blog-slider__controls" aria-label="Writings pages">
          <button type="button" onClick={() => setPage((n) => Math.max(0, n - 1))} disabled={currentPage === 0}>
            <span aria-hidden="true">&larr;</span> Previous
          </button>
          <span aria-live="polite">Page {currentPage + 1} of {pageCount}</span>
          <button type="button" onClick={() => setPage((n) => Math.min(pageCount - 1, n + 1))} disabled={currentPage >= pageCount - 1}>
            Next <span aria-hidden="true">&rarr;</span>
          </button>
        </nav>
      )}
    </div>
  );
}
