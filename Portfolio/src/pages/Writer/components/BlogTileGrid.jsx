import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../../../lib/portfolioApi";
import { colorsForList } from "../blogColors";
import "./BlogTileGrid.css";

export default function BlogTileGrid({ articles = [] }) {
  if (articles.length === 0) {
    return <p className="section-copy centered-status">No articles found.</p>;
  }

  const colors = colorsForList(articles);

  return (
    <div className="blog-tiles">
      {articles.map((post, i) => {
        const c = colors[i];
        const cover = post.coverImage || post.image_url;
        return (
          <Link
            key={post.id}
            to={`/writer/${post.slug || post.id}`}
            state={{ color: c.name }}
            className={`blog-tile ${cover ? "blog-tile--image" : ""} ${i % 2 ? "blog-tile--poster" : ""}`}
            style={{ "--tile-bg": c.bg, "--tile-ink": c.ink }}
          >
            {cover ? (
              <span className="blog-tile__art">
                <img src={resolveMediaUrl(cover)} alt="" loading="lazy" />
              </span>
            ) : (
              <span className="blog-tile__big-title">{post.title}</span>
            )}
            <span className="blog-tile__meta">
              {cover && <span className="blog-tile__title">{post.title}</span>}
              <span className="blog-tile__eyebrow">
                {[post.type, post.date].filter(Boolean).join(" · ")}
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
