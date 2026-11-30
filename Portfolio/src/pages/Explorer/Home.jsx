import { useState } from "react";
import { Link } from "react-router-dom";
import { usePortfolioData } from "../../context/PortfolioDataContext";
import explorerImage from "../../assets/images/explorer.jpg";
import ExplorerBoard from "./ExplorerBoard";
import "./Home.css";

const FILTERS = [
  { label: "All", match: () => true },
  { label: "Experiments", match: (c) => c === "Experiments" },
  { label: "Rabbit Hole", match: (c) => c === "Rabbit Hole" },
  { label: "PRDs & BRDs", match: (c) => c === "PRDs & Case Studies" || c === "PRDs & BRDs" },
  { label: "Desk Notes", match: (c) => c === "Desk Notes" },
];

export default function ExplorerHome() {
  const { explorations } = usePortfolioData();
  const [activeFilter, setActiveFilter] = useState("All");

  const items = explorations.filter((e) => e.isPublished !== false);
  const filter = FILTERS.find((f) => f.label === activeFilter) ?? FILTERS[0];

  return (
    <div className="explorer-page-wrapper">
      <header className="explorer-simple-nav">
        <Link to="/" className="explorer-back-cta">
          ← Back to Profiles
        </Link>
      </header>

      <section className="explorer-hero-section">
        <div className="explorer-hero-container">
          <div className="explorer-hero-text">
            <p className="explorer-hero-kicker">Case files · product teardowns</p>
            <h1 className="explorer-hero-title">
              things i&apos;ve been <span className="explorer-hero-highlight">messing with lately...</span>
            </h1>
          </div>

          <div className="explorer-hero-illustration">
            <img src={explorerImage} alt="Esha Bajaj - Explorer" className="explorer-woman-img" />
          </div>
        </div>
      </section>

      <section className="explorer-content-section">
        <div className="explorer-filter-bar" role="group" aria-label="Filter case files">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              className={`explorer-filter-btn ${activeFilter === f.label ? "is-active" : ""}`}
              aria-pressed={activeFilter === f.label}
              onClick={() => setActiveFilter(f.label)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {items.length === 0 ? (
          <p className="explorer-empty">No case files yet.</p>
        ) : (
          <ExplorerBoard items={items} isDimmed={(item) => !filter.match(item.category)} />
        )}
      </section>
    </div>
  );
}
