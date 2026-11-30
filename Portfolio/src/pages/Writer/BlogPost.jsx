import { useParams, Link } from "react-router-dom";
import { usePortfolioData } from "../../context/PortfolioDataContext";
import { resolveMediaUrl } from "../../lib/portfolioApi";
import "./Writer.css";

export default function BlogPost() {
  const { postId } = useParams();
  const { articles, dataReady } = usePortfolioData();
  const post = articles.find((article) => String(article.id) === postId);
  const loading = !dataReady;

  const paragraphs = post?.content
    ? post.content.split("\n\n").map((p) => p.trim()).filter(Boolean)
    : [];

  return (
    <div className="writer-page">
      <header className="writer-nav">
        <Link to="/writer" className="writer-nav__logo">
          Writer
        </Link>
      </header>

      <section className="writer-section writer-blogs">
        <div className="section-header centered">
          <Link to="/writer" className="back-link">
            ← Back to writer
          </Link>

          {loading && <p className="section-copy centered-status">Loading post…</p>}

          {!loading && !post && (
            <p className="section-copy centered-status">Blog post not found.</p>
          )}

          {!loading && post && (
            <>
              <span className="section-label">Blog post</span>
              <h1 className="section-title blog-detail-title">{post.title}</h1>
              <div className="signature">esha Bajaj</div>

              {(post.image_url || post.coverImage) && (
                <div className="blog-detail-image">
                  <img
                    src={resolveMediaUrl(post.image_url || post.coverImage)}
                    alt={post.title}
                    loading="lazy"
                  />
                </div>
              )}

              <p className="section-copy">
                Published {post.created_at && !Number.isNaN(new Date(post.created_at).getTime())
                  ? new Date(post.created_at).toLocaleDateString()
                  : post.created_at || post.date || "Recently"}
              </p>

              <div className="blog-detail-content">
                {paragraphs.length === 0 ? (
                  <p className="section-copy">No content available.</p>
                ) : (
                  paragraphs.map((text, i) => (
                    <p key={i} className="happy-monkey-regular">
                      {text}
                    </p>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
