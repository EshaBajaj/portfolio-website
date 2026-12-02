import "./CaseStudyBoard.css";

// Pin positions (% of the header). Pins with a theme carry a chit; the last two sit behind the illustration.
const PINS = [
  { x: 4, y: 12, theme: "Gen AI" },
  { x: 28, y: 6, theme: "Development" },
  { x: 56, y: 8, theme: "User Research" },
  { x: 5, y: 76, theme: "Data Analysis" },
  { x: 31, y: 82, theme: "Product Strategy" },
  { x: 60, y: 78, theme: "Tools & Systems" },
  { x: 84, y: 34 },
  { x: 86, y: 70 },
];

// Strings between pins; they cross behind the stamp and run behind the illustration.
const STRINGS = [
  [0, 5],
  [3, 2],
  [1, 4],
  [0, 6],
  [3, 7],
  [2, 6],
];

const TILTS = [-3, 2, -2, 3, -1, 2];

function stringPath(a, b) {
  // viewBox is 1000 x 400; each string sags a little in the middle.
  const ax = a.x * 10, ay = a.y * 4, bx = b.x * 10, by = b.y * 4;
  return `M${ax},${ay} Q${(ax + bx) / 2},${(ay + by) / 2 + 18} ${bx},${by}`;
}

/**
 * Explorer header: "Product Thinking" stamp, red strings between pins, and a theme chit
 * on each pin that filters the case files. The illustration sits in front of everything.
 */
export default function CaseStudyBoard({ photo, photoAlt = "Esha Bajaj exploring product ideas", photoStyle, counts = {}, active = "All", onSelect }) {
  return (
    <div className="pt-hero">
      <svg className="pt-hero__strings" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true">
        {STRINGS.map(([a, b]) => (
          <path key={`${a}-${b}`} d={stringPath(PINS[a], PINS[b])} />
        ))}
      </svg>

      <h1 className="pt-hero__stamp">Product Thinking</h1>

      {PINS.map((p, i) =>
        p.theme ? (
          <button
            key={i}
            type="button"
            className={`pt-hero__chit ${active === p.theme ? "is-active" : ""}`}
            style={{ left: `${p.x}%`, top: `${p.y}%`, "--tilt": `${TILTS[i]}deg` }}
            aria-pressed={active === p.theme}
            onClick={() => onSelect?.(active === p.theme ? "All" : p.theme)}
          >
            <span className="pt-hero__pin" aria-hidden="true" />
            {p.theme}
            <span className="pt-hero__count">{counts[p.theme] || 0}</span>
          </button>
        ) : (
          <span
            key={i}
            className="pt-hero__pin pt-hero__pin--loose"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            aria-hidden="true"
          />
        )
      )}

      <img src={photo} alt={photoAlt} style={photoStyle} className="pt-hero__girl" />
    </div>
  );
}
