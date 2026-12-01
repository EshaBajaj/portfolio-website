import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePortfolioData } from "../../context/PortfolioDataContext";
import { THREADS, sortNewestFirst, threadFor } from "../../lib/portfolioMappers";
import explorerImage from "../../assets/images/explorer.webp";
import ExplorerBoard from "./ExplorerBoard";
import CaseStudyBoard from "./CaseStudyBoard";
import "./Home.css";
import { usePageMeta } from "../../lib/seo";

export default function ExplorerHome() {
  const { explorations } = usePortfolioData();
  usePageMeta({
    title: "Product Case Studies",
    description: "Product thinking by Esha Bajaj: case studies on Gen AI, user research, product strategy and the systems behind them.",
    path: "/explorer",
  });
  const [activeSkill, setActiveSkill] = useState("All");
  const items = sortNewestFirst(explorations.filter((e) => e.isPublished !== false));
  const counts = useMemo(() => {
    const result = Object.fromEntries(THREADS.map((skill) => [skill, 0]));
    items.forEach((item) => {
      const skill = threadFor(item);
      result[skill] = (result[skill] || 0) + 1;
    });
    return result;
  }, [items]);
  const visibleItems = activeSkill === "All"
    ? items
    : items.filter((item) => threadFor(item) === activeSkill);

  return (
    <div className="explorer-page-wrapper">
      <header className="explorer-simple-nav">
        <Link to="/" className="explorer-back-cta">&larr; Back to Profiles</Link>
      </header>

      <main className="explorer-product-map">
        <section className="explorer-hero-section">
          <CaseStudyBoard photo={explorerImage} counts={counts} active={activeSkill} onSelect={setActiveSkill} />
          <div className="explorer-hero-text">
            <p className="explorer-hero-kicker">Technical Product Management</p>
            <p className="explorer-hero-subtitle">
              How I explore problems, understand people, and turn ideas into useful products.
            </p>
          </div>
        </section>

        <section className="explorer-content-section">
          <div className="explorer-case-heading">
            <div>
              <p className="explorer-hero-kicker">Research / experiments / case studies</p>
              <h2>{activeSkill === "All" ? "Case files" : activeSkill}</h2>
            </div>
            <span className="explorer-case-count">
              {visibleItems.length} {visibleItems.length === 1 ? "case file" : "case files"}
              {activeSkill !== "All" && (
                <button type="button" className="explorer-show-all" onClick={() => setActiveSkill("All")}>
                  Show all
                </button>
              )}
            </span>
          </div>

          {visibleItems.length === 0 ? (
            <p className="explorer-empty">
              {items.length ? "No case files in this skill area yet." : "No case files yet."}
            </p>
          ) : (
            <ExplorerBoard items={visibleItems} />
          )}
        </section>
      </main>
    </div>
  );
}
