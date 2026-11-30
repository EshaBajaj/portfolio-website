import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { threadFor } from "../../lib/portfolioMappers";
import { resolveMediaUrl } from "../../lib/portfolioApi";

/** Sideways slider of case-file cards with arrow buttons; the page filters which items are passed in. */
export default function ExplorerBoard({ items }) {
  const trackRef = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const updateEdges = useCallback(() => {
    const t = trackRef.current;
    if (!t) return;
    setEdges({ start: t.scrollLeft <= 2, end: t.scrollLeft + t.clientWidth >= t.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    const t = trackRef.current;
    if (!t) return undefined;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(t);
    t.addEventListener("scroll", updateEdges, { passive: true });
    return () => {
      observer.disconnect();
      t.removeEventListener("scroll", updateEdges);
    };
  }, [updateEdges, items.length]);

  const slide = (dir) => {
    const t = trackRef.current;
    if (!t) return;
    const card = t.querySelector(".case-card");
    const step = card ? card.getBoundingClientRect().width + 24 : t.clientWidth;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    t.scrollBy({ left: dir * step, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div className="board board--slider">
      <div className="board__arrows">
        <button type="button" className="board__arrow" onClick={() => slide(-1)} disabled={edges.start} aria-label="Previous case files">
          ←
        </button>
        <button type="button" className="board__arrow" onClick={() => slide(1)} disabled={edges.end} aria-label="Next case files">
          →
        </button>
      </div>
      <ol className="board__cards" ref={trackRef} tabIndex={0} aria-label="Case files, scroll sideways">
        {items.map((item, i) => {
          const thread = threadFor(item);
          return (
            <li key={item.id} className={`case-card case-card--${thread.replace(/&/g, "and").replace(/[^a-z]/gi, "").toLowerCase()}`}>
              <Link to={`/explorer/${item.slug || item.id}`} className="case-card__link">
                <span className="case-card__strip">
                  {item.coverImage && (
                    <img
                      src={resolveMediaUrl(item.coverImage)}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        // Broken image: fall back to the case code.
                        e.currentTarget.hidden = true;
                        e.currentTarget.nextSibling.hidden = false;
                      }}
                    />
                  )}
                  <span className="case-card__code" hidden={Boolean(item.coverImage)}>
                    {thread.toUpperCase()} / {String(i + 1).padStart(2, "0")}
                  </span>
                </span>
                <span className="case-card__body">
                  <span className="case-card__eyebrow">
                    {thread}
                    {item.badgeLabel ? ` · ${item.badgeLabel}` : ""}
                  </span>
                  <span className="case-card__title">{item.title}</span>
                  {item.summary && <span className="case-card__summary">{item.summary}</span>}
                  <span className="case-card__foot">
                    <span>Case {String(i + 1).padStart(2, "0")}{item.date ? ` · ${item.date}` : ""}</span>
                    <span className="case-card__cta">Read teardown →</span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
