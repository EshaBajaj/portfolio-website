import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { usePortfolioData } from "../../context/PortfolioDataContext";
import { resolveMediaUrl } from "../../lib/portfolioApi";
import MarkdownArticle from "../../components/Reader/MarkdownArticle";
import FloatingToc from "../../components/Reader/FloatingToc";
import PostExtras from "../../components/Reader/PostExtras";
import { collectSections } from "../../components/Reader/headings";
import BackButton from "../../components/Reader/BackButton";
import { articleJsonLd, snippet, usePageMeta } from "../../lib/seo";
import { postTime } from "../../lib/portfolioMappers";
import { colorForPost, TILE_COLORS } from "./blogColors";
import "./BlogPaper.css";

export default function BlogPost() {
  const { postId } = useParams();
  const { articles, dataReady } = usePortfolioData();

  const found = articles.find((a) => a.slug === postId || String(a.id) === postId);
  const post = found && found.isPublished !== false ? found : null;

  const description = post ? snippet(post.subtitle || post.excerpt || post.content) : "";
  const path = `/writer/${postId}`;
  const image = post?.coverImage ? resolveMediaUrl(post.coverImage) : undefined;
  usePageMeta({
    title: post?.title || (dataReady ? "Post not found" : "Writing"),
    description,
    path,
    image,
    type: "article",
    noindex: dataReady && !post,
    jsonLd: post && articleJsonLd({ title: post.title, description, path, image, published: postTime(post) || undefined }),
  });

  const bodyRef = useRef(null);
  const [headings, setHeadings] = useState([]);

  // Read sections from the rendered post (headings, or automatic parts when it has none).
  useEffect(() => {
    const frame = requestAnimationFrame(() => setHeadings(collectSections(bodyRef.current?.firstElementChild)));
    return () => cancelAnimationFrame(frame);
  }, [post?.content]);
  const tile = post ? colorForPost(post.id) : TILE_COLORS[7];

  return (
    <div className="blog-paper-page" style={{ "--tile-bg": tile.bg, "--tile-ink": tile.ink }}>
      <header className="blog-paper-nav">
        <Link to="/writer#blogs" state={{ restoreScroll: true }} className="blog-paper-nav__back">
          ← Back to writer
        </Link>
      </header>

      {!post && !dataReady && <p className="blog-paper-status">Loading post…</p>}
      {!post && dataReady && <p className="blog-paper-status">Blog post not found.</p>}

      {post && (
        <>
          <BackButton to="/writer#blogs" label="All writing" />
          {post.showToc !== false && <FloatingToc headings={headings} />}

          <article className="blog-paper">
            <header className="blog-paper__head">
              <p className="blog-paper__eyebrow">
                {[post.type, post.date, post.readTime].filter(Boolean).join(" · ")}
              </p>
              <h1 className="blog-paper__title">{post.title}</h1>
              {post.subtitle && <p className="blog-paper__subtitle">{post.subtitle}</p>}
              <p className="blog-paper__signature">— Esha Bajaj</p>
            </header>

            {post.coverImage && (
              <figure className="blog-paper__cover">
                <img src={resolveMediaUrl(post.coverImage)} alt="" />
              </figure>
            )}

            <div ref={bodyRef}>
              <MarkdownArticle content={post.content} className="blog-paper__body" />
            </div>

            <PostExtras gallery={post.gallery} links={post.links} className="blog-paper__extras" />
          </article>
        </>
      )}
    </div>
  );
}
