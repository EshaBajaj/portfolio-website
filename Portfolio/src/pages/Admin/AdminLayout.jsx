import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getAdminSession, logoutAdmin } from "../../lib/portfolioApi";
import { usePortfolioData } from "../../context/PortfolioDataContext";
import ProjectsTab from "./tabs/ProjectsTab";
import ArticlesTab from "./tabs/ArticlesTab";
import ExplorationsTab from "./tabs/ExplorationsTab";
import ProfileTab from "./tabs/ProfileTab";
import ExperienceTab from "./tabs/ExperienceTab";
import PhotosTab from "./tabs/PhotosTab";
import "./Admin.css";
import { usePageMeta } from "../../lib/seo";

/** Header pill: whether the last change reached the live site. */
function SaveIndicator({ saving, error, lastSavedAt, onRetry }) {
  if (saving) {
    return <span className="admin-save-pill admin-save-pill--saving" role="status">Saving…</span>;
  }
  if (error) {
    return (
      <span className="admin-save-pill admin-save-pill--error" role="alert">
        Not saved
        <button type="button" onClick={onRetry}>Retry</button>
      </span>
    );
  }
  const time = lastSavedAt?.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return (
    <span className="admin-save-pill admin-save-pill--ok" role="status">
      {time ? `All changes saved · live · ${time}` : "Connected · live"}
    </span>
  );
}

export default function AdminLayout() {
  usePageMeta({ title: "Admin", path: "/admin", noindex: true });
  const [activeTab, setActiveTab] = useState("projects");
  const [authenticated, setAuthenticated] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const navigate = useNavigate();
  const { dataReady, needsInitialization, initializeSharedData, saving, saveError, lastSavedAt, retrySharedData } =
    usePortfolioData();

  useEffect(() => {
    if (!dataReady) return undefined;
    let current = true;

    async function checkSession() {
      try {
        const session = await getAdminSession();
        if (!current) return;
        if (!session.authenticated) {
          navigate("/admin/login", { replace: true });
          return;
        }
        if (needsInitialization) await initializeSharedData();
        if (current) setAuthenticated(true);
      } catch {
        if (current) navigate("/admin/login", { replace: true });
      }
    }

    checkSession();
    return () => {
      current = false;
    };
  }, [dataReady, initializeSharedData, navigate, needsInitialization]);

  const handleLogout = async () => {
    try {
      await logoutAdmin();
      setLogoutError("");
      navigate("/admin/login", { replace: true });
    } catch (error) {
      setLogoutError(error.message);
    }
  };

  if (!dataReady || !authenticated) {
    return <div className="admin-login-page">Checking admin session…</div>;
  }

  return (
    <div className="admin-layout">
      {/* Top Navbar */}
      <header className="admin-header">
        <div className="admin-header-brand">
          <span className="admin-brand-title">Portfolio CMS Dashboard</span>
          <SaveIndicator saving={saving} error={saveError} lastSavedAt={lastSavedAt} onRetry={retrySharedData} />
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="admin-link-btn"
            onClick={() => navigate("/recruiter")}
          >
            Recruiter View ↗
          </button>
          <button
            type="button"
            className="admin-link-btn"
            onClick={() => navigate("/writer")}
          >
            Writer View ↗
          </button>
          <button
            type="button"
            className="admin-link-btn"
            onClick={() => navigate("/explorer")}
          >
            Explorer View ↗
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--small admin-btn--secondary"
            onClick={handleLogout}
          >
            Sign Out
          </button>
        </div>
      </header>

      {logoutError && <p className="admin-error-text" role="alert">{logoutError}</p>}

      <div className="admin-body">
        {/* Sidebar Nav */}
        <aside className="admin-sidebar">
          <nav className="admin-nav-list">
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "projects" ? "is-active" : ""}`}
              onClick={() => setActiveTab("projects")}
            >
              Recruiter Projects
            </button>
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "articles" ? "is-active" : ""}`}
              onClick={() => setActiveTab("articles")}
            >
              Blogs & Commercials
            </button>
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "explorations" ? "is-active" : ""}`}
              onClick={() => setActiveTab("explorations")}
            >
              Explorer (PRDs & Notes)
            </button>
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "profile" ? "is-active" : ""}`}
              onClick={() => setActiveTab("profile")}
            >
              Profile & Education
            </button>
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "experience" ? "is-active" : ""}`}
              onClick={() => setActiveTab("experience")}
            >
              Experience
            </button>
            <button
              type="button"
              className={`admin-nav-item ${activeTab === "photos" ? "is-active" : ""}`}
              onClick={() => setActiveTab("photos")}
            >
              Photos
            </button>
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="admin-content">
          {activeTab === "projects" && <ProjectsTab />}
          {activeTab === "articles" && <ArticlesTab />}
          {activeTab === "explorations" && <ExplorationsTab />}
          {activeTab === "profile" && <ProfileTab />}
          {activeTab === "experience" && <ExperienceTab />}
          {activeTab === "photos" && <PhotosTab />}
        </main>
      </div>
    </div>
  );
}
