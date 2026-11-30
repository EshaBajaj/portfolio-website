import { useState } from "react";
import { usePortfolioData } from "../../../context/PortfolioDataContext";
import { resolveMediaUrl } from "../../../lib/portfolioApi";
import { makeSlug } from "../../../lib/portfolioMappers";
import {
  GalleryField,
  ImageField,
  LinksField,
  MarkdownField,
  PublishFields,
} from "../components/PostFields";

const EMPTY = {
  title: "",
  subtitle: "",
  type: "Blogs",
  date: "",
  readTime: "",
  coverImage: "",
  excerpt: "",
  content: "",
  slug: "",
  gallery: [],
  links: [],
  showToc: true,
  isPublished: true,
};

export default function ArticlesTab() {
  const { articles, addArticle, updateArticle, deleteArticle } = usePortfolioData();
  const [editingArticle, setEditingArticle] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState(EMPTY);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const set = (key) => (value) => setFormData((prev) => ({ ...prev, [key]: value }));
  const close = () => {
    setIsCreating(false);
    setEditingArticle(null);
    setSaveError("");
  };

  const openCreateModal = () => {
    setFormData({
      ...EMPTY,
      date: new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }),
      readTime: "5 min read",
    });
    setSlugTouched(false);
    setIsCreating(true);
    setEditingArticle(null);
  };

  const openEditModal = (art) => {
    setFormData({ ...EMPTY, ...art, links: art.links ?? [], gallery: art.gallery ?? [] });
    setSlugTouched(true);
    setEditingArticle(art);
    setIsCreating(false);
  };

  const otherSlugs = articles.filter((a) => a.id !== editingArticle?.id).map((a) => a.slug);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      slug: formData.slug || makeSlug(formData.title, otherSlugs),
      links: formData.links.filter((l) => l.url),
    };
    setSaving(true);
    const saved = isCreating
      ? await addArticle(payload)
      : await updateArticle(editingArticle.id, payload);
    setSaving(false);
    if (!saved) {
      setSaveError("Saved on this device, but the portfolio API didn't accept it. Use Retry in the alert at the top of the page.");
      return;
    }
    close();
  };

  return (
    <div className="admin-tab">
      <div className="admin-tab-header">
        <div>
          <h3>Writings & Commercial Work</h3>
          <p>Manage technical essays, blogs, and commercial client case studies.</p>
        </div>
        <button type="button" className="admin-btn admin-btn--primary" onClick={openCreateModal}>
          + Add New Article / Client Work
        </button>
      </div>

      <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Cover</th>
              <th>Title & Details</th>
              <th>Category</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {articles.map((art) => (
              <tr key={art.id}>
                <td style={{ width: "70px" }}>
                  {art.coverImage ? (
                    <img
                      src={resolveMediaUrl(art.coverImage)}
                      alt={art.title}
                      style={{ width: "56px", height: "40px", objectFit: "cover", borderRadius: "4px" }}
                    />
                  ) : (
                    <span className="admin-subtext">No pic</span>
                  )}
                </td>
                <td>
                  <strong>{art.title}</strong>
                  <br />
                  <span className="admin-subtext">{art.excerpt?.slice(0, 65)}...</span>
                </td>
                <td>
                  <span className={`admin-badge ${art.type === "Commercials" ? "admin-badge--commercial" : ""}`}>
                    {art.type === "Commercials" ? "Commercials" : "Blogs"}
                  </span>{" "}
                  {art.isPublished === false && <span className="admin-badge admin-badge--draft">Draft</span>}
                </td>
                <td>{art.date}</td>
                <td>
                  <div className="admin-action-btns">
                    <button type="button" className="admin-btn admin-btn--small" onClick={() => openEditModal(art)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--small admin-btn--danger"
                      onClick={() => {
                        if (confirm(`Delete article "${art.title}"?`)) deleteArticle(art.id);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(isCreating || editingArticle) && (
        <div className="admin-modal-overlay">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h4>{isCreating ? "Add New Content" : "Edit Article / Case Study"}</h4>
              <button type="button" className="admin-modal-close" onClick={close}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="admin-form">
              <div className="admin-form-group">
                <label>Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      title,
                      slug: slugTouched ? prev.slug : makeSlug(title, otherSlugs),
                    }));
                  }}
                  required
                />
              </div>

              <PublishFields
                basePath="/writer"
                slug={formData.slug}
                onSlug={(v) => {
                  setSlugTouched(true);
                  set("slug")(v);
                }}
                showToc={formData.showToc}
                onShowToc={set("showToc")}
                isPublished={formData.isPublished}
                onPublished={set("isPublished")}
              />

              <div className="admin-form-grid">
                <div className="admin-form-group">
                  <label>Category *</label>
                  <select value={formData.type} onChange={(e) => set("type")(e.target.value)} required>
                    <option value="Blogs">Blogs</option>
                    <option value="Commercials">Commercials</option>
                  </select>
                </div>

                <div className="admin-form-group">
                  <label>Date</label>
                  <input
                    type="text"
                    value={formData.date}
                    onChange={(e) => set("date")(e.target.value)}
                    placeholder="Sep 2025"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Read Time</label>
                  <input
                    type="text"
                    value={formData.readTime}
                    onChange={(e) => set("readTime")(e.target.value)}
                    placeholder="5 min read"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Subtitle</label>
                  <input type="text" value={formData.subtitle} onChange={(e) => set("subtitle")(e.target.value)} />
                </div>
              </div>

              <ImageField
                label="Cover image (optional)"
                value={formData.coverImage}
                onChange={set("coverImage")}
                folder="blogs"
              />

              <div className="admin-form-group">
                <label>Excerpt (optional — taken from the content if empty)</label>
                <textarea rows={2} value={formData.excerpt} onChange={(e) => set("excerpt")(e.target.value)} />
              </div>

              <MarkdownField label="Content *" value={formData.content} onChange={set("content")} required />

              <GalleryField value={formData.gallery} onChange={set("gallery")} folder="blogs" />
              <LinksField value={formData.links} onChange={set("links")} />

              {saveError && <p className="admin-form-error">{saveError}</p>}

              <div className="admin-modal-footer">
                <button type="button" className="admin-btn admin-btn--secondary" onClick={close}>
                  {saveError ? "Close" : "Cancel"}
                </button>
                <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
                  {saving ? "Saving…" : "Save Article"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
