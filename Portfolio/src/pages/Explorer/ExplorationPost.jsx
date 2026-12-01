import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { usePortfolioData } from "../../context/PortfolioDataContext";
import { sortNewestFirst, threadFor } from "../../lib/portfolioMappers";
import { resolveMediaUrl } from "../../lib/portfolioApi";
import MarkdownArticle from "../../components/Reader/MarkdownArticle";
import FloatingToc from "../../components/Reader/FloatingToc";
import PostExtras from "../../components/Reader/PostExtras";
import { extractHeadings } from "../../components/Reader/headings";
import BackButton from "../../components/Reader/BackButton";
import { articleJsonLd, snippet, usePageMeta } from "../../lib/seo";
import { postTime } from "../../lib/portfolioMappers";
import "./CaseFile.css";

export default function ExplorationPost() {
  const { slug } = useParams();
  const { explorations, dataReady } = usePortfolioData();

  // Same order and numbering as the board: published case files, newest first.
  const cases = sortNewestFirst(explorations.filter((e) => e.isPublished !== false));
  const index = cases.findIndex((e) => e.slug === slug || String(e.id) === slug);
  const item = index >= 0 ? cases[index] : null;
  const prev = index > 0 ? cases[index - 1] : null;
  const next = index >= 0 && index < cases.length - 1 ? cases[index + 1] : null;

  const description = item ? snippet(item.summary || item.content) : "";
  const path = `/explorer/${slug}`;
  const image = item?.coverImage ? resolveMediaUrl(item.coverImage) : undefined;
  usePageMeta({
    title: item?.title || (dataReady ? "Case study not found" : "Product Case Studies"),
    description,
    path,
    image,
    type: "article",
    noindex: dataReady && !item,
    jsonLd: item && articleJsonLd({ title: item.title, description, path, image, published: postTime(item) || undefined, type: "Article" }),
  });

  const headings = useMemo(() => extractHeadings(item?.content), [item?.content]);
  const caseNo = String((index >= 0 ? index : 0) + 1).padStart(2, "0");

  return (
    <div className="case-page">
      <header className="case-page__nav">
        <Link to="/explorer" state={{ restoreScroll: true }} className="case-page__back">
          ← Back to the board
        </Link>
      </header>

      {!item && !dataReady && <p className="case-page__status">Loading case file…</p>}
      {!item && dataReady && <p className="case-page__status">Case file not found.</p>}

      {item && (
        <>
          <BackButton to="/explorer" label="All case studies" />
          {item.showToc !== false && <FloatingToc headings={headings} tone="red" />}

          <article className="case-file">
            <span className="case-file__pin" aria-hidden="true" />
            <header className="case-file__head">
              <p className="case-file__meta">
                <span className="case-file__stamp">Case {caseNo}</span>
                <span>{threadFor(item)}</span>
                {item.badgeLabel && <span>{item.badgeLabel}</span>}
                {item.date && <span>{item.date}</span>}
              </p>
              <h1 className="case-file__title">{item.title}</h1>
              {item.summary && <p className="case-file__summary">{item.summary}</p>}
              {item.tags.length > 0 && (
                <ul className="case-file__tags">
                  {item.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
            </header>

            {item.coverImage && (
              <figure className="case-file__cover">
                <img src={resolveMediaUrl(item.coverImage)} alt="" />
              </figure>
            )}

            {(item.whyBuilt || item.whatLearned) && (
              <div className="case-file__evidence">
                {item.whyBuilt && (
                  <section>
                    <h2 className="case-file__evidence-label">The question</h2>
                    <p>{item.whyBuilt}</p>
                  </section>
                )}
                {item.whatLearned && (
                  <section>
                    <h2 className="case-file__evidence-label">What I found</h2>
                    <p>{item.whatLearned}</p>
                  </section>
                )}
              </div>
            )}

            {item.content && <MarkdownArticle content={item.content} className="case-file__body" />}

            <PostExtras gallery={item.gallery} links={item.links} className="case-file__extras" />
          </article>

          {(prev || next) && (
            <nav className="case-nav" aria-label="More case files">
              {prev ? (
                <Link to={`/explorer/${prev.slug || prev.id}`} className="case-nav__link">
                  <span className="case-nav__dir">← Previous case</span>
                  <span className="case-nav__title">{prev.title}</span>
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link to={`/explorer/${next.slug || next.id}`} className="case-nav__link case-nav__link--next">
                  <span className="case-nav__dir">Next case →</span>
                  <span className="case-nav__title">{next.title}</span>
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
