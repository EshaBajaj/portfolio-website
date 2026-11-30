import { useEffect, useState } from "react";
import "./FloatingToc.css";

/**
 * Scrollspy table of contents.
 * Desktop: margin stack of dashes that expands into an outline on hover/focus.
 * Mobile (<768px): compact tick-bar pill that opens a bottom sheet.
 */
export default function FloatingToc({ headings, tone = "ink" }) {
  const [activeId, setActiveId] = useState(headings[0]?.id);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    const els = headings.map((h) => document.getElementById(h.id)).filter(Boolean);
    if (els.length === 0) return;

    // Active = last heading that has scrolled past the top band.
    const update = () => {
      let current = els[0].id;
      for (const el of els) {
        if (el.getBoundingClientRect().top <= 140) current = el.id;
      }
      setActiveId(current);
    };

    const observer = new IntersectionObserver(update, {
      rootMargin: "-120px 0px -55% 0px",
      threshold: [0, 1],
    });
    els.forEach((el) => observer.observe(el));
    update();
    return () => observer.disconnect();
  }, [headings]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e) => e.key === "Escape" && setSheetOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetOpen]);

  if (headings.length < 2) return null;

  const go = (id) => (e) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
    setActiveId(id);
    setSheetOpen(false);
  };

  const activeIndex = Math.max(0, headings.findIndex((h) => h.id === activeId));

  const items = (variant) =>
    headings.map((h) => (
      <li key={h.id} className={`ftoc__item ftoc__item--h${h.level} ${h.id === activeId ? "is-active" : ""}`}>
        <a href={`#${h.id}`} onClick={go(h.id)} aria-current={h.id === activeId ? "location" : undefined}>
          {variant === "rail" && <span className="ftoc__dash" aria-hidden="true" />}
          <span className="ftoc__label">{h.text}</span>
        </a>
      </li>
    ));

  return (
    <div className={`ftoc ftoc--${tone}`}>
      <nav className="ftoc__rail" aria-label="Table of contents">
        <p className="ftoc__title">On this page</p>
        <ol>{items("rail")}</ol>
      </nav>

      <button
        type="button"
        className="ftoc__pill"
        aria-label={`Table of contents, section ${activeIndex + 1} of ${headings.length}`}
        aria-expanded={sheetOpen}
        onClick={() => setSheetOpen(true)}
      >
        {headings.map((h, i) => (
          <span key={h.id} className={`ftoc__tick ${i === activeIndex ? "is-active" : ""}`} aria-hidden="true" />
        ))}
      </button>

      {sheetOpen && (
        <div className="ftoc__backdrop" onClick={() => setSheetOpen(false)}>
          <nav className="ftoc__sheet" aria-label="Table of contents" onClick={(e) => e.stopPropagation()}>
            <div className="ftoc__sheet-head">
              <p className="ftoc__title">On this page</p>
              <button type="button" className="ftoc__close" onClick={() => setSheetOpen(false)} aria-label="Close">
                ✕
              </button>
            </div>
            <ol>{items("sheet")}</ol>
          </nav>
        </div>
      )}
    </div>
  );
}
