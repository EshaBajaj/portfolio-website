import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { threadFor } from "../../lib/portfolioMappers";
import { resolveMediaUrl } from "../../lib/portfolioApi";

const MOBILE_QUERY = "(max-width: 767px)";

function sagPath(a, b) {
  // A string pinned at both ends droops a little under its own weight.
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 + Math.min(60, Math.hypot(b.x - a.x, b.y - a.y) * 0.12);
  return `M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`;
}

function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const onChange = () => setMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return mobile;
}

/**
 * Evidence board: cards pinned over a red "PRODUCT THINKING" title, with red
 * threads running from the centre to every card on the same theme.
 */
export default function ExplorerBoard({ items, isDimmed }) {
  const boardRef = useRef(null);
  const hubRef = useRef(null);
  const pinRefs = useRef(new Map());
  const [geo, setGeo] = useState({ w: 0, h: 0, hub: null, pins: {} });
  const [hoverThread, setHoverThread] = useState(null);
  const mobile = useIsMobile();

  const measure = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;
    const box = board.getBoundingClientRect();
    const center = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
    };
    const pins = {};
    pinRefs.current.forEach((el, id) => {
      if (el) pins[id] = center(el);
    });
    setGeo({ w: box.width, h: box.height, hub: hubRef.current ? center(hubRef.current) : null, pins });
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [measure, items, mobile]);

  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (boardRef.current) ro.observe(boardRef.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  // Group cards by thread, keeping board order.
  const threads = new Map();
  items.forEach((item) => {
    const t = threadFor(item);
    if (!threads.has(t)) threads.set(t, []);
    threads.get(t).push(item);
  });

  const segments = [];
  const labels = [];
  if (mobile) {
    // One thread down the side, through every card in order.
    for (let i = 1; i < items.length; i++) {
      const a = geo.pins[items[i - 1].id];
      const b = geo.pins[items[i].id];
      if (a && b) segments.push({ key: `m${i}`, d: `M${a.x},${a.y} L${b.x},${b.y}`, thread: null });
    }
  } else if (geo.hub) {
    threads.forEach((list, thread) => {
      let prev = geo.hub;
      list.forEach((item, i) => {
        const p = geo.pins[item.id];
        if (!p) return;
        segments.push({ key: `${thread}-${i}`, d: sagPath(prev, p), thread, dim: isDimmed(item) });
        if (i === 0) {
          labels.push({ thread, x: prev.x + (p.x - prev.x) * 0.3, y: prev.y + (p.y - prev.y) * 0.3 });
        }
        prev = p;
      });
    });
  }

  // Cards sit above and below a central band holding the title and the hub.
  const split = mobile ? items.length : Math.ceil(items.length / 2);
  const top = items.slice(0, split);
  const bottom = items.slice(split);

  const renderCard = (item, i) => {
          const thread = threadFor(item);
          return (
            <li
              key={item.id}
              className={`case-card case-card--${thread.replace(/\s+/g, "").toLowerCase()} ${
                isDimmed(item) ? "is-dim" : ""
              }`}
              style={{ "--tilt": `${[-1.2, 0.8, -0.4, 1.1, -0.9, 0.5][i % 6]}deg` }}
              onMouseEnter={() => setHoverThread(thread)}
              onMouseLeave={() => setHoverThread(null)}
            >
              <span
                className="case-card__pin"
                ref={(el) => (el ? pinRefs.current.set(item.id, el) : pinRefs.current.delete(item.id))}
                aria-hidden="true"
              />
              <Link to={`/explorer/${item.slug || item.id}`} className="case-card__link">
                <span className="case-card__strip">
                  {item.coverImage && (
                    <img
                      src={resolveMediaUrl(item.coverImage)}
                      alt=""
                      loading="lazy"
                      onLoad={measure}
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
          };

  return (
    <div ref={boardRef} className={`board ${mobile ? "board--mobile" : ""}`}>
      <svg className="board__threads" width={geo.w} height={geo.h} aria-hidden="true">
        {segments.map((s) => (
          <path
            key={s.key}
            d={s.d}
            className={`board__thread ${s.dim ? "is-dim" : ""} ${
              hoverThread && s.thread === hoverThread ? "is-hot" : ""
            }`}
          />
        ))}
        {labels.map((l) => (
          <g key={l.thread} transform={`translate(${l.x} ${l.y})`} className="board__label">
            <rect x={-(l.thread.length * 4.2 + 10)} y="-11" width={l.thread.length * 8.4 + 20} height="22" rx="2" />
            <text textAnchor="middle" dy="4">
              {l.thread.toUpperCase()}
            </text>
          </g>
        ))}
      </svg>

      <ol className="board__cards board__cards--top">{top.map((item) => renderCard(item, items.indexOf(item)))}</ol>
      <div className="board__band">
        <div className="board__title" aria-hidden={!mobile}>
          <span>PRODUCT</span>
          <span>THINKING</span>
        </div>
        {!mobile && <span ref={hubRef} className="board__hub" />}
      </div>
      <ol className="board__cards board__cards--bottom">
        {bottom.map((item) => renderCard(item, items.indexOf(item)))}
      </ol>
    </div>
  );
}
