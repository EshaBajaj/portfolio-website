import { useState } from "react";
import { Link } from "react-router-dom";
import { usePortfolioData } from "../../context/PortfolioDataContext";
import { sortNewestFirst } from "../../lib/portfolioMappers";
import BlogTileGrid from "./components/BlogTileGrid";
import PhotoGallery from "../../components/PhotoGallery";
import { resolvePageImage } from "../../lib/pageImages";
import "./Writer.css";
import { usePageMeta } from "../../lib/seo";

const PROMISE_CARDS = [
  { color: "lavender", title: "YOUR VISION?", text: "I research, ideate, and create content that resonates with your audience and aligns with your brand's values." },
  { color: "lime", title: "MY PROCESS?", text: "Fast, fun, and stress-free for You, with regular check-ins to ensure we're on track." },
  { color: "sky", title: "END RESULT?", text: "Make an engaging audience connection that drives results and I get paid for my work!" },
];

const JOURNEY = [
  { year: "2023", script: "Volunteered Writing", text: "Began sharing ideas and stories for a Youtube Channel (Peepal FArm Toons)", side: "right", imageSlot: "writerJourney1", logo: true },
  { year: "2025", script: "Content Writer and Strategist", text: "Worked in a startup Vertical generating content for customer acquisition and retention(Sheriyans Coding School)", side: "left", imageSlot: "writerJourney2", logo: true },
  { year: "2026", script: "building this space", text: "Building this personal project ,giving creative Freedom to the Writer in me ", side: "right", imageSlot: "writerJourney3" },
];

export default function Home() {
  const { articles, dataReady, photos = [], profile } = usePortfolioData();
  const heroPhoto = resolvePageImage(profile, "writerHero");
  const hasPhotos = photos.some((p) => p.page === "writer");
  usePageMeta({
    title: "Writing",
    description: "Essays and notes by Esha Bajaj on building products, engineering, AI and what she learns along the way.",
    path: "/writer",
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");

  const allArticles = sortNewestFirst(articles.filter((a) => a.isPublished !== false));

  const filteredArticles = activeCategory === "All"
    ? allArticles
    : allArticles.filter((a) => a.type === activeCategory);

  return (
    <div className="writer-page">
      <header className="writer-nav">
        <Link to="/" className="writer-nav__logo">
          Portfolio
        </Link>
        <button
          type="button"
          className={`writer-nav__toggle ${menuOpen ? "is-open" : ""}`}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span />
          <span />
          <span />
        </button>
        <nav className={`writer-nav__links ${menuOpen ? "is-open" : ""}`}>
          <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
          <a href="#blogs" onClick={() => setMenuOpen(false)}>Writings & Work</a>
          <a href="#promise" onClick={() => setMenuOpen(false)}>Promise</a>
          <a href="#journey" onClick={() => setMenuOpen(false)}>Journey</a>
        </nav>
      </header>

      <section className="writer-section writer-hero" id="about">
        <div className="writer-hero__visual">
          <div className="writer-hero__scallop" aria-hidden="true" />
          <div className="writer-hero__photo-frame" style={heroPhoto.style}>
            <img src={heroPhoto.src} alt={heroPhoto.alt} className="writer-hero__photo" />
          </div>
          <p className="writer-hero__script">SECRET! I don&apos;t ask ChatGPT to write</p>
        </div>
        <div className="writer-hero__copy">
          <span className="writer-hero__arrow" aria-hidden="true">
            ↘
          </span>
          <h1 className="writer-hero__title">
          I create <span className="writer-hero__title-serif">TIMELESS STORIES</span>{" "}
            <em>for</em> <strong>retention, recall,</strong> and{" "}
            <strong>real audience connection</strong>
          </h1>
          <p className="writer-hero__text">
            This is my writer lane
          </p>
        </div>
      </section>

      <section className="writer-section writer-blogs" id="blogs">
        <div className="section-header centered">
          <span className="section-label">PUBLISHED WRITINGS & PROJECTS</span>
          <h2 className="section-title">Blogs & Commercials</h2>
        </div>

        {/* Category Segregation Filter */}
        <div className="writer-filter-bar">
          <button
            type="button"
            className={`writer-filter-btn ${activeCategory === "All" ? "is-active" : ""}`}
            onClick={() => setActiveCategory("All")}
          >
            All ({allArticles.length})
          </button>
          <button
            type="button"
            className={`writer-filter-btn ${activeCategory === "Blogs" ? "is-active" : ""}`}
            onClick={() => setActiveCategory("Blogs")}
          >
            Blogs
          </button>
          <button
            type="button"
            className={`writer-filter-btn ${activeCategory === "Commercials" ? "is-active" : ""}`}
            onClick={() => setActiveCategory("Commercials")}
          >
            Commercials
          </button>
        </div>

        {!dataReady ? (
          <p className="section-copy centered-status">Loading publications...</p>
        ) : (
          <BlogTileGrid key={activeCategory} articles={filteredArticles} />
        )}
      </section>

      <section className="writer-section writer-promise writer-promise--compact" id="promise">
        <div className="writer-promise__header">
          <h2 className="writer-promise__title">
            A PROMISE <em>from</em> MY BRAND <em>to</em> YOURS
          </h2>
          <p className="writer-promise__intro">How do I approach writing</p>
        </div>
        <div className="writer-promise__grid">
          {PROMISE_CARDS.map((card, i) => (
            <article key={card.title} className="writer-promise-mini">
              <span className="writer-promise-mini__no">0{i + 1}</span>
              <h3 className="writer-promise-mini__title">{card.title}</h3>
              <p className="writer-promise-mini__text">{card.text}</p>
            </article>
          ))}
        </div>
      </section>


      <section className="writer-section writer-journey" id="journey">
        <h2 className="writer-journey__title">
          My JOURNEY <span className="writer-journey__script">(so far)</span>
        </h2>
        <div className="writer-journey__timeline">
          {JOURNEY.map((item) => {
            const image = resolvePageImage(profile, item.imageSlot);
            return (
            <article
              key={item.year}
              className={`writer-journey__entry writer-journey__entry--${item.side}`}
            >
              <div className="writer-journey__content">
                <p className="writer-journey__year">{item.year}</p>
                <p className="writer-journey__script-line">{item.script}</p>
                <p className="writer-journey__text">{item.text}</p>
              </div>
              <div className="writer-journey__media">
                <img
                  src={image.src}
                  alt={image.alt}
                  style={image.style}
                  className={`writer-journey__thumb ${item.logo ? "writer-journey__thumb--logo" : ""}`}
                />
              </div>
            </article>
            );
          })}
        </div>
      </section>

      {hasPhotos && (
        <section className="writer-section writer-photos" id="photos">
          <div className="section-header centered">
            <span className="section-label">SNAPSHOTS</span>
            <h2 className="section-title">Moments along the way</h2>
          </div>
          <PhotoGallery page="writer" className="writer-gallery" />
        </section>
      )}

      <footer className="writer-footer">
        <Link to="/" className="writer-footer__back">
           Back to profiles
        </Link>
      </footer>
    </div>
  );
}
