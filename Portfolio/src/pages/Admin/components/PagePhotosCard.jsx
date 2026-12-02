import { useState } from "react";
import { usePortfolioData } from "../../../context/PortfolioDataContext";
import { PAGE_IMAGE_SLOTS, resolvePageImage, sizeFromForm, sizeToForm } from "../../../lib/pageImages";
import { IMAGE_ACCEPT, uploadMedia } from "./uploadMedia";
import { SaveMessage } from "./SaveStatus";
import { useSaveStatus } from "./useSaveStatus";
import SizeFields from "./SizeFields";

/** One built-in photo: replace it with an upload, edit its text, or go back to the original. */
function PageImageSlot({ slot }) {
  const { profile, updatePageImage } = usePortfolioData();
  const saved = profile.pageImages?.[slot.key];
  const current = resolvePageImage(profile, slot.key);
  const initial = { url: saved?.url || "", alt: current.alt, caption: current.caption, ...sizeToForm(saved) };
  const [form, setForm] = useState(initial);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [status, run] = useSaveStatus();
  const changed = JSON.stringify(form) !== JSON.stringify(initial);
  const busy = uploading || status.state === "saving";
  const preview = resolvePageImage({ pageImages: { [slot.key]: form.url ? form : undefined } }, slot.key).src;

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file (JPEG, PNG, WebP, GIF or AVIF).");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const url = await uploadMedia(file);
      setForm((f) => ({ ...f, url }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const save = (e) => {
    e.preventDefault();
    const value = {
      alt: form.alt.trim(),
      ...(slot.hasCaption ? { caption: form.caption.trim() } : {}),
      ...sizeFromForm(form),
    };
    if (form.url) value.url = form.url;
    run(() => updatePageImage(slot.key, value));
  };

  const restore = () => {
    if (!confirm(`Put the original ${slot.label.toLowerCase()} back? This updates the live site.`)) return;
    setForm({ url: "", alt: slot.alt, caption: slot.caption || "", ...sizeToForm(null) });
    run(() => updatePageImage(slot.key, null));
  };

  return (
    <li className="admin-photo-item">
      <img src={preview} alt="" className="admin-photo-item__thumb admin-photo-item__thumb--contain" />
      <form onSubmit={save} className="admin-form admin-photo-item__form">
        <div>
          <strong>{slot.label}</strong>{" "}
          <span className="admin-subtext">{saved?.url ? "· your photo" : "· original"}</span>
          {slot.hint && <span className="admin-subtext" style={{ display: "block" }}>{slot.hint}</span>}
        </div>
        <div className="admin-form-grid">
          <div className="admin-form-group">
            <label htmlFor={`pi-${slot.key}-alt`}>Description for screen readers</label>
            <input
              id={`pi-${slot.key}-alt`}
              type="text"
              value={form.alt}
              onChange={(e) => setForm({ ...form, alt: e.target.value })}
            />
          </div>
          {slot.hasCaption && (
            <div className="admin-form-group">
              <label htmlFor={`pi-${slot.key}-cap`}>Caption (leave empty to hide)</label>
              <input
                id={`pi-${slot.key}-cap`}
                type="text"
                value={form.caption}
                onChange={(e) => setForm({ ...form, caption: e.target.value })}
              />
            </div>
          )}
        </div>
        <SizeFields value={form} onChange={setForm} idPrefix={`pi-${slot.key}`} defaults={slot.defaultSize} />
        {error && <span className="admin-field-error">{error}</span>}
        <div className="admin-form-actions">
          <label className="admin-btn admin-btn--secondary admin-btn--small admin-file-btn">
            {uploading ? "Uploading…" : "Replace photo"}
            <input type="file" accept={IMAGE_ACCEPT} hidden onChange={upload} disabled={busy} />
          </label>
          <button type="submit" className="admin-btn admin-btn--primary admin-btn--small" disabled={!changed || busy}>
            Save
          </button>
          {(saved || changed) && (
            <button type="button" className="admin-btn admin-btn--small admin-btn--danger" onClick={restore} disabled={busy}>
              Restore original
            </button>
          )}
          {changed && status.state !== "saving" && <span className="admin-subtext">Unsaved changes</span>}
          <SaveMessage status={status} />
        </div>
      </form>
    </li>
  );
}

export default function PagePhotosCard() {
  const pages = [...new Set(PAGE_IMAGE_SLOTS.map((slot) => slot.page))];
  return (
    <div className="admin-card">
      <h4>Page photos</h4>
      <p className="admin-subtext">The photos already on your pages. Replace any of them, or put the original back.</p>
      {pages.map((page) => (
        <div key={page} className="admin-page-photos">
          <p className="admin-edu-add__title">{page}</p>
          <ul className="admin-photo-list">
            {PAGE_IMAGE_SLOTS.filter((slot) => slot.page === page).map((slot) => (
              <PageImageSlot key={slot.key} slot={slot} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
