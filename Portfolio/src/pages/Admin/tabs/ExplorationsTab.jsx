import { useState } from "react";
import { usePortfolioData } from "../../../context/PortfolioDataContext";
import { resolveMediaUrl } from "../../../lib/portfolioApi";
import { THREADS, makeSlug, threadFor } from "../../../lib/portfolioMappers";
import {
  GalleryField,
  ImageField,
  LinksField,
  MarkdownField,
  PublishFields,
} from "../components/PostFields";

const EMPTY = {
  title: "",
  category: "PRDs & Case Studies",
  badgeLabel: "",
  thread: "Strategy",
  coverImage: "",
  summary: "",
  content: "",
  tagsStr: "",
  whyBuilt: "",
  whatLearned: "",
  publishedAt: "",
  slug: "",
  gallery: [],
  links: [],
  showToc: true,
  isPublished: true,
};

export default function ExplorationsTab() {
  const { explorations = [], addExploration, updateExploration, deleteExploration } = usePortfolioData();
  const [editingItem, setEditingItem] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState(EMPTY);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const set = (key) => (value) => setFormData((prev) => ({ ...prev, [key]: value }));
  const close = () => {
    setIsCreating(false);
    setEditingItem(null);
    setSaveError("");
  };

  const openCreateModal = () => {
    setFormData({ ...EMPTY, publishedAt: new Date().toISOString().slice(0, 10) });
    setSlugTouched(false);
    setIsCreating(true);
    setEditingItem(null);
  };

  const openEditModal = (item) => {
    setFormData({
      ...EMPTY,
      ...item,
      thread: threadFor(item),
      tagsStr: (item.tags || []).join(", "),
      publishedAt: item.publishedAt ? String(item.publishedAt).slice(0, 10) : "",
      links: item.links ?? [],
      gallery: item.gallery ?? [],
    });
    setSlugTouched(true);
    setEditingItem(item);
    setIsCreating(false);
  };

  const otherSlugs = explorations.filter((x) => x.id !== editingItem?.id).map((x) => x.slug);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { tagsStr, ...rest } = formData;
    const payload = {
      ...rest,
      badgeLabel: formData.badgeLabel || formData.category,
      tags: tagsStr.split(",").map((t) => t.trim()).filter(Boolean),
      slug: formData.slug || makeSlug(formData.title, otherSlugs),
      links: formData.links.filter((l) => l.url),
    };
    setSaving(true);
    const saved = isCreating
      ? await addExploration(payload)
      : await updateExploration(editingItem.id, payload);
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
          <h3>Explorer case files (teardowns, PRDs, experiments)</h3>
          <p>Each one is a card on the board and a full page at /explorer/&lt;slug&gt;.</p>
        </div>
        <button type="button" className="admin-btn admin-btn--primary" onClick={openCreateModal}>
          + Add New Case File
        </button>
      </div>

      <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Image</th>
              <th>Title & Details</th>
              <th>Thread / Category</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {explorations.map((item) => (
              <tr key={item.id}>
                <td style={{ width: "70px" }}>
                  {item.coverImage ? (
                    <img
                      src={resolveMediaUrl(item.coverImage)}
                      alt={item.title}
                      style={{ width: "56px", height: "40px", objectFit: "cover", borderRadius: "4px" }}
                    />
                  ) : (
                    <span className="admin-subtext">No pic</span>
                  )}
                </td>
                <td>
                  <strong>{item.title}</strong>
                  <br />
                  <span className="admin-subtext">{item.summary?.slice(0, 65)}...</span>
                </td>
                <td>
                  <span className="admin-badge">{threadFor(item)}</span>{" "}
                  <span className="admin-subtext">{item.category}</span>{" "}
                  {item.isPublished === false && <span className="admin-badge admin-badge--draft">Draft</span>}
                </td>
                <td>
                  <div className="admin-action-btns">
                    <button type="button" className="admin-btn admin-btn--small" onClick={() => openEditModal(item)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--small admin-btn--danger"
                      onClick={() => {
                        if (confirm(`Delete "${item.title}"?`)) deleteExploration(item.id);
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

      {(isCreating || editingItem) && (
        <div className="admin-modal-overlay">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h4>{isCreating ? "Add Case File" : "Edit Case File"}</h4>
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
                basePath="/explorer"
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
                  <label>Board thread *</label>
                  <select value={formData.thread} onChange={(e) => set("thread")(e.target.value)} required>
                    {THREADS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-form-group">
                  <label>Filter category *</label>
                  <select value={formData.category} onChange={(e) => set("category")(e.target.value)} required>
                    <option value="PRDs & Case Studies">PRDs & Case Studies</option>
                    <option value="Experiments">Experiments</option>
                    <option value="Rabbit Hole">Rabbit Hole</option>
                    <option value="Desk Notes">Desk Notes / 2:17 AM Thoughts</option>
                  </select>
                </div>

                <div className="admin-form-group">
                  <label>Card label</label>
                  <input
                    type="text"
                    value={formData.badgeLabel}
                    onChange={(e) => set("badgeLabel")(e.target.value)}
                    placeholder="Teardown, PRD & User Flow…"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Published on</label>
                  <input
                    type="date"
                    value={formData.publishedAt}
                    onChange={(e) => set("publishedAt")(e.target.value)}
                  />
                </div>
              </div>

              <div className="admin-form-group">
                <label>Card summary *</label>
                <textarea rows={2} value={formData.summary} onChange={(e) => set("summary")(e.target.value)} required />
              </div>

              <ImageField
                label="Cover image (optional)"
                value={formData.coverImage}
                onChange={set("coverImage")}
                folder="explorations"
              />

              <div className="admin-form-grid">
                <div className="admin-form-group">
                  <label>The question (optional)</label>
                  <textarea rows={2} value={formData.whyBuilt} onChange={(e) => set("whyBuilt")(e.target.value)} />
                </div>
                <div className="admin-form-group">
                  <label>What I found (optional)</label>
                  <textarea
                    rows={2}
                    value={formData.whatLearned}
                    onChange={(e) => set("whatLearned")(e.target.value)}
                  />
                </div>
              </div>

              <MarkdownField label="Full write-up (optional)" value={formData.content} onChange={set("content")} />

              <div className="admin-form-group">
                <label>Tags (comma separated)</label>
                <input
                  type="text"
                  value={formData.tagsStr}
                  onChange={(e) => set("tagsStr")(e.target.value)}
                  placeholder="Onboarding, PLG, AI"
                />
              </div>

              <GalleryField value={formData.gallery} onChange={set("gallery")} folder="explorations" />
              <LinksField value={formData.links} onChange={set("links")} />

              {saveError && <p className="admin-form-error">{saveError}</p>}

              <div className="admin-modal-footer">
                <button type="button" className="admin-btn admin-btn--secondary" onClick={close}>
                  {saveError ? "Close" : "Cancel"}
                </button>
                <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
                  {saving ? "Saving…" : "Save Case File"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
