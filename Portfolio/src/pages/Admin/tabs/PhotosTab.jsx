import { useState } from "react";
import { usePortfolioData } from "../../../context/PortfolioDataContext";
import { resolveMediaUrl } from "../../../lib/portfolioApi";
import { PHOTO_PAGES } from "../../../lib/portfolioMappers";
import { sizeFromForm, sizeToForm } from "../../../lib/pageImages";
import SizeFields from "../components/SizeFields";
import { IMAGE_ACCEPT, uploadMedia } from "../components/uploadMedia";
import { SaveMessage } from "../components/SaveStatus";
import { useSaveStatus } from "../components/useSaveStatus";
import PagePhotosCard from "../components/PagePhotosCard";

const EMPTY = { page: "recruiter", url: "", caption: "", alt: "", ...sizeToForm(null) };
const GALLERY_DEFAULT_SIZE = { width: 260 };

function PhotoRow({ photo, isFirst, isLast, busy, run }) {
  const { updatePhoto, deletePhoto, movePhoto } = usePortfolioData();
  const initial = { page: photo.page, caption: photo.caption, alt: photo.alt, ...sizeToForm(photo) };
  const [form, setForm] = useState(initial);
  const changed = JSON.stringify(form) !== JSON.stringify(initial);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const save = (e) => {
    e.preventDefault();
    run(() =>
      updatePhoto(photo.id, { page: form.page, caption: form.caption.trim(), alt: form.alt.trim(), ...sizeFromForm(form) })
    );
  };

  const remove = () => {
    if (confirm("Remove this photo from the site? This updates the live site.")) run(() => deletePhoto(photo.id));
  };

  return (
    <li className="admin-photo-item">
      <img src={resolveMediaUrl(photo.url)} alt="" className="admin-photo-item__thumb" />
      <form onSubmit={save} className="admin-form admin-photo-item__form">
        <div className="admin-form-grid">
          <div className="admin-form-group">
            <label htmlFor={`ph-${photo.id}-page`}>Show on</label>
            <select id={`ph-${photo.id}-page`} value={form.page} onChange={set("page")}>
              {PHOTO_PAGES.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>
          <div className="admin-form-group">
            <label htmlFor={`ph-${photo.id}-cap`}>Caption</label>
            <input id={`ph-${photo.id}-cap`} type="text" value={form.caption} onChange={set("caption")} />
          </div>
        </div>
        <div className="admin-form-group">
          <label htmlFor={`ph-${photo.id}-alt`}>Description for screen readers</label>
          <input id={`ph-${photo.id}-alt`} type="text" value={form.alt} onChange={set("alt")} />
        </div>
        <SizeFields value={form} onChange={setForm} idPrefix={`ph-${photo.id}`} defaults={GALLERY_DEFAULT_SIZE} />
        <div className="admin-form-actions">
          <button type="submit" className="admin-btn admin-btn--primary admin-btn--small" disabled={!changed || busy}>
            Save
          </button>
          <button type="button" className="admin-btn admin-btn--small admin-btn--secondary" onClick={() => run(() => movePhoto(photo.id, -1))} disabled={isFirst || busy} aria-label="Move photo earlier">
            ↑
          </button>
          <button type="button" className="admin-btn admin-btn--small admin-btn--secondary" onClick={() => run(() => movePhoto(photo.id, 1))} disabled={isLast || busy} aria-label="Move photo later">
            ↓
          </button>
          <button type="button" className="admin-btn admin-btn--small admin-btn--danger" onClick={remove}>
            Remove
          </button>
        </div>
      </form>
    </li>
  );
}

export default function PhotosTab() {
  const { photos = [], addPhoto } = usePortfolioData();
  const [newPhoto, setNewPhoto] = useState(EMPTY);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [status, run] = useSaveStatus();
  const busy = status.state === "saving";

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Choose an image file (JPEG, PNG, WebP, GIF or AVIF).");
      return;
    }
    setUploading(true);
    setUploadError("");
    try {
      const url = await uploadMedia(file);
      setNewPhoto((current) => ({ ...current, url }));
    } catch (error) {
      setUploadError(error.message);
    } finally {
      setUploading(false);
    }
  };

  const add = async (e) => {
    e.preventDefault();
    if (!newPhoto.url) return;
    const photo = {
      page: newPhoto.page,
      url: newPhoto.url,
      caption: newPhoto.caption.trim(),
      alt: newPhoto.alt.trim(),
      ...sizeFromForm(newPhoto),
    };
    if (await run(() => addPhoto(photo))) setNewPhoto({ ...EMPTY, page: newPhoto.page });
  };

  return (
    <div className="admin-tab">
      <div className="admin-tab-header">
        <div>
          <h3>Photos</h3>
          <p>Replace the photos already on your pages, or add more: extra photos appear in a gallery on the page you choose.</p>
        </div>
      </div>

      <div className="admin-stack">
        <PagePhotosCard />

        <div className="admin-card">
          <h4>Add a gallery photo</h4>
          <form onSubmit={add} className="admin-form">
            <div className="admin-inline-row">
              <label className="admin-btn admin-btn--secondary admin-file-btn">
                {uploading ? "Uploading…" : newPhoto.url ? "Choose a different image" : "Choose image"}
                <input type="file" accept={IMAGE_ACCEPT} hidden onChange={upload} disabled={uploading} />
              </label>
              {newPhoto.url && <img src={resolveMediaUrl(newPhoto.url)} alt="" className="admin-photo-preview" />}
            </div>
            {uploadError && <span className="admin-field-error">{uploadError}</span>}

            <div className="admin-form-grid">
              <div className="admin-form-group">
                <label htmlFor="ph-new-page">Show on</label>
                <select id="ph-new-page" value={newPhoto.page} onChange={(e) => setNewPhoto({ ...newPhoto, page: e.target.value })}>
                  {PHOTO_PAGES.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div className="admin-form-group">
                <label htmlFor="ph-new-cap">Caption (optional)</label>
                <input
                  id="ph-new-cap"
                  type="text"
                  value={newPhoto.caption}
                  onChange={(e) => setNewPhoto({ ...newPhoto, caption: e.target.value })}
                  placeholder="Demo day at PW Institute of Innovation"
                />
              </div>
            </div>
            <div className="admin-form-group">
              <label htmlFor="ph-new-alt">Description for screen readers</label>
              <input
                id="ph-new-alt"
                type="text"
                value={newPhoto.alt}
                onChange={(e) => setNewPhoto({ ...newPhoto, alt: e.target.value })}
                placeholder="Esha presenting a project on stage"
              />
            </div>
            <SizeFields value={newPhoto} onChange={setNewPhoto} idPrefix="ph-new" defaults={GALLERY_DEFAULT_SIZE} />
            <div className="admin-form-actions">
              <button type="submit" className="admin-btn admin-btn--primary" disabled={!newPhoto.url || uploading || busy}>
                {busy ? "Saving…" : "Add photo"}
              </button>
              <SaveMessage status={status} />
            </div>
          </form>
        </div>

        {PHOTO_PAGES.map((page) => {
          const pagePhotos = photos.filter((p) => p.page === page.value);
          return (
            <div className="admin-card" key={page.value}>
              <h4>
                {page.label} <span className="admin-subtext">({pagePhotos.length})</span>
              </h4>
              {pagePhotos.length === 0 ? (
                <p className="admin-subtext">No photos yet. The gallery stays hidden on this page until you add one.</p>
              ) : (
                <ul className="admin-photo-list">
                  {pagePhotos.map((photo, i) => (
                    <PhotoRow
                      key={`${photo.id}-${photo.page}`}
                      photo={photo}
                      isFirst={i === 0}
                      isLast={i === pagePhotos.length - 1}
                      busy={busy}
                      run={run}
                    />
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
