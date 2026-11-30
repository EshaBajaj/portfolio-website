import { useState } from "react";
import MarkdownArticle from "../../../components/Reader/MarkdownArticle";
import { resolveMediaUrl } from "../../../lib/portfolioApi";
import { IMAGE_ACCEPT, uploadMedia } from "./uploadMedia";

function useUpload(folder) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const upload = async (file) => {
    setBusy(true);
    setError("");
    try {
      return await uploadMedia(file, folder);
    } catch (err) {
      setError(err.message || "Upload failed");
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, upload };
}

export function ImageField({ label, value, onChange, folder }) {
  const { busy, error, upload } = useUpload(folder);
  return (
    <div className="admin-form-group">
      <label>{label}</label>
      <div className="admin-image-field">
        {value && <img src={resolveMediaUrl(value)} alt="" className="admin-image-field__preview" />}
        <div className="admin-image-field__inputs">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Paste an image URL, or upload →"
          />
          <div className="admin-inline-row">
            <label className="admin-btn admin-btn--small admin-file-btn">
              {busy ? "Uploading…" : "Upload image"}
              <input
                type="file"
                accept={IMAGE_ACCEPT}
                hidden
                disabled={busy}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  const url = await upload(file);
                  if (url) onChange(url);
                }}
              />
            </label>
            {value && (
              <button type="button" className="admin-btn admin-btn--small" onClick={() => onChange("")}>
                Remove
              </button>
            )}
          </div>
          {error && <span className="admin-field-error">{error}</span>}
        </div>
      </div>
    </div>
  );
}

export function GalleryField({ value = [], onChange, folder }) {
  const { busy, error, upload } = useUpload(folder);
  const [url, setUrl] = useState("");
  return (
    <div className="admin-form-group">
      <label>Gallery (optional)</label>
      {value.length > 0 && (
        <div className="admin-gallery">
          {value.map((src, i) => (
            <div key={src + i} className="admin-gallery__item">
              <img src={resolveMediaUrl(src)} alt="" />
              <button
                type="button"
                aria-label="Remove image"
                onClick={() => onChange(value.filter((_, k) => k !== i))}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="admin-inline-row">
        <input type="text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Image URL" />
        <button
          type="button"
          className="admin-btn admin-btn--small"
          disabled={!url.trim()}
          onClick={() => {
            onChange([...value, url.trim()]);
            setUrl("");
          }}
        >
          Add
        </button>
        <label className="admin-btn admin-btn--small admin-file-btn">
          {busy ? "Uploading…" : "Upload"}
          <input
            type="file"
            accept={IMAGE_ACCEPT}
            multiple
            hidden
            disabled={busy}
            onChange={async (e) => {
              const files = [...(e.target.files || [])];
              e.target.value = "";
              const urls = [];
              for (const f of files) {
                const u = await upload(f);
                if (u) urls.push(u);
              }
              if (urls.length) onChange([...value, ...urls]);
            }}
          />
        </label>
      </div>
      {error && <span className="admin-field-error">{error}</span>}
    </div>
  );
}

export function LinksField({ value = [], onChange }) {
  const update = (i, key, v) => onChange(value.map((l, k) => (k === i ? { ...l, [key]: v } : l)));
  return (
    <div className="admin-form-group">
      <label>Links (optional)</label>
      {value.map((l, i) => (
        <div key={i} className="admin-inline-row">
          <input
            type="text"
            value={l.label}
            onChange={(e) => update(i, "label", e.target.value)}
            placeholder="Label (e.g. View PRD)"
          />
          <input
            type="url"
            value={l.url}
            onChange={(e) => update(i, "url", e.target.value)}
            placeholder="https://…"
          />
          <button
            type="button"
            className="admin-btn admin-btn--small admin-btn--danger"
            onClick={() => onChange(value.filter((_, k) => k !== i))}
            aria-label="Remove link"
          >
            ✕
          </button>
        </div>
      ))}
      <div>
        <button
          type="button"
          className="admin-btn admin-btn--small"
          onClick={() => onChange([...value, { label: "", url: "" }])}
        >
          + Add link
        </button>
      </div>
    </div>
  );
}

export function MarkdownField({ label, value, onChange, required }) {
  const [preview, setPreview] = useState(false);
  return (
    <div className="admin-form-group">
      <div className="admin-md-head">
        <label>{label}</label>
        <div className="admin-md-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={!preview} onClick={() => setPreview(false)}>
            Write
          </button>
          <button type="button" role="tab" aria-selected={preview} onClick={() => setPreview(true)}>
            Preview
          </button>
        </div>
      </div>
      {preview ? (
        <div className="admin-md-preview">
          <MarkdownArticle content={value || "_Nothing to preview yet._"} />
        </div>
      ) : (
        <textarea
          rows={14}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          placeholder={"## Section heading\n\nWrite in markdown. ## and ### headings build the table of contents.\n\n- lists, **bold**, [links](https://…), ![images](https://…), tables"}
          className="admin-md-textarea"
        />
      )}
      <span className="admin-subtext">
        Use <code>##</code> / <code>###</code> headings — they appear in the floating table of contents.
      </span>
    </div>
  );
}

export function PublishFields({ slug, onSlug, showToc, onShowToc, isPublished, onPublished, basePath }) {
  return (
    <div className="admin-form-grid">
      <div className="admin-form-group">
        <label>URL slug</label>
        <input
          type="text"
          value={slug}
          onChange={(e) => onSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
          placeholder="generated from the title"
        />
        <span className="admin-subtext">
          {basePath}/{slug || "…"}
        </span>
      </div>
      <div className="admin-form-group admin-checks">
        <label className="admin-check">
          <input type="checkbox" checked={isPublished} onChange={(e) => onPublished(e.target.checked)} />
          Published (unticked = draft, hidden from the site)
        </label>
        <label className="admin-check">
          <input type="checkbox" checked={showToc} onChange={(e) => onShowToc(e.target.checked)} />
          Show table of contents
        </label>
      </div>
    </div>
  );
}
