import { useRef, useState } from "react";
import { usePortfolioData } from "../../../context/PortfolioDataContext";
import { resolveMediaUrl } from "../../../lib/portfolioApi";
import { uploadMedia } from "../components/uploadMedia";

const DEFAULT_GITHUB = "https://github.com/eshabajaj";

/** Accepts full https:// links, mailto: links, and files uploaded here (/media/...). */
function isValidLink(value) {
  if (!value) return true;
  if (/^\/media\/[\w-]+\.\w+$/.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" || url.protocol === "mailto:";
  } catch {
    return false;
  }
}

/** Tracks one form's save so the button and message reflect what really happened. */
function useSaveStatus() {
  const [status, setStatus] = useState({ state: "idle", message: "" });
  const timer = useRef(0);

  const run = async (save) => {
    clearTimeout(timer.current);
    setStatus({ state: "saving", message: "Saving…" });
    const ok = await save();
    if (ok) {
      setStatus({ state: "saved", message: "Saved. It's live on the site now." });
      timer.current = setTimeout(() => setStatus({ state: "idle", message: "" }), 4000);
    } else {
      setStatus({ state: "error", message: "Not saved. See the message at the top of the page, then try again." });
    }
    return ok;
  };
  return [status, run];
}

function SaveMessage({ status }) {
  if (status.state === "idle") return null;
  return (
    <p className={`admin-save-msg admin-save-msg--${status.state}`} role={status.state === "error" ? "alert" : "status"}>
      {status.message}
    </p>
  );
}

function ProfileCard() {
  const { profile, updateProfile } = usePortfolioData();
  const initial = {
    name: profile.name || "",
    roleTitle: profile.roleTitle || "",
    email: profile.email || "",
    bio: profile.bio || "",
  };
  const [form, setForm] = useState(initial);
  const [status, run] = useSaveStatus();
  const changed = JSON.stringify(form) !== JSON.stringify(initial);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    run(() => updateProfile(form));
  };

  return (
    <div className="admin-card">
      <h4>Profile</h4>
      <form onSubmit={submit} className="admin-form">
        <div className="admin-form-grid">
          <div className="admin-form-group">
            <label htmlFor="pf-name">Full name</label>
            <input id="pf-name" type="text" value={form.name} onChange={set("name")} required />
          </div>
          <div className="admin-form-group">
            <label htmlFor="pf-role">Role / subtitle</label>
            <input id="pf-role" type="text" value={form.roleTitle} onChange={set("roleTitle")} />
          </div>
          <div className="admin-form-group">
            <label htmlFor="pf-email">Contact email</label>
            <input id="pf-email" type="email" value={form.email} onChange={set("email")} required />
          </div>
        </div>
        <div className="admin-form-group">
          <label htmlFor="pf-bio">Bio (shown on the Recruiter page)</label>
          <textarea id="pf-bio" rows={4} value={form.bio} onChange={set("bio")} required />
        </div>
        <div className="admin-form-actions">
          <button type="submit" className="admin-btn admin-btn--primary" disabled={!changed || status.state === "saving"}>
            {status.state === "saving" ? "Saving…" : "Save profile"}
          </button>
          {changed && status.state !== "saving" && <span className="admin-subtext">Unsaved changes</span>}
          <SaveMessage status={status} />
        </div>
      </form>
    </div>
  );
}

function LinksCard() {
  const { profile, updateProfile } = usePortfolioData();
  const initial = {
    resumeUrl: profile.resumeUrl || "",
    githubUrl: profile.githubUrl ?? DEFAULT_GITHUB,
    linkedinUrl: profile.linkedinUrl || "",
    links: Array.isArray(profile.links) ? profile.links : [],
  };
  const [form, setForm] = useState(initial);
  const [status, run] = useSaveStatus();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const changed = JSON.stringify(form) !== JSON.stringify(initial);

  const invalid = [
    ["Résumé", form.resumeUrl],
    ["GitHub", form.githubUrl],
    ["LinkedIn", form.linkedinUrl],
    ...form.links.map((l) => [l.label || "Extra link", l.url]),
  ].filter(([, url]) => !isValidLink(url.trim()));

  const setLink = (i, key, value) =>
    setForm({ ...form, links: form.links.map((l, j) => (j === i ? { ...l, [key]: value } : l)) });

  const uploadResume = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf") {
      setUploadError("Choose a PDF file.");
      return;
    }
    setUploading(true);
    setUploadError("");
    try {
      const url = await uploadMedia(file);
      setForm((current) => ({ ...current, resumeUrl: url }));
    } catch (error) {
      setUploadError(error.message);
    } finally {
      setUploading(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (invalid.length) return;
    const clean = {
      resumeUrl: form.resumeUrl.trim(),
      githubUrl: form.githubUrl.trim(),
      linkedinUrl: form.linkedinUrl.trim(),
      links: form.links
        .map((l) => ({ label: l.label.trim(), url: l.url.trim() }))
        .filter((l) => l.label && l.url),
    };
    setForm(clean);
    run(() => updateProfile(clean));
  };

  return (
    <div className="admin-card">
      <h4>Links &amp; résumé</h4>
      <form onSubmit={submit} className="admin-form">
        <div className="admin-form-group">
          <label htmlFor="ln-resume">Résumé</label>
          <div className="admin-inline-row">
            <input
              id="ln-resume"
              type="text"
              inputMode="url"
              placeholder="Paste a Google Drive / PDF link, or upload a PDF"
              value={form.resumeUrl}
              onChange={(e) => setForm({ ...form, resumeUrl: e.target.value })}
            />
            <label className="admin-btn admin-btn--secondary admin-file-btn">
              {uploading ? "Uploading…" : "Upload PDF"}
              <input type="file" accept="application/pdf" hidden onChange={uploadResume} disabled={uploading} />
            </label>
            {form.resumeUrl && isValidLink(form.resumeUrl.trim()) && (
              <a className="admin-btn admin-btn--secondary" href={resolveMediaUrl(form.resumeUrl.trim())} target="_blank" rel="noreferrer">
                Open ↗
              </a>
            )}
          </div>
          <span className="admin-subtext">
            Used by every &ldquo;View Resume&rdquo; button. For a Drive file, set sharing to &ldquo;Anyone with the link&rdquo;. Uploaded PDFs: 4 MB max.
          </span>
          {uploadError && <span className="admin-field-error">{uploadError}</span>}
        </div>

        <div className="admin-form-grid">
          <div className="admin-form-group">
            <label htmlFor="ln-github">GitHub</label>
            <input
              id="ln-github"
              type="text"
              inputMode="url"
              placeholder="https://github.com/…"
              value={form.githubUrl}
              onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
            />
          </div>
          <div className="admin-form-group">
            <label htmlFor="ln-linkedin">LinkedIn</label>
            <input
              id="ln-linkedin"
              type="text"
              inputMode="url"
              placeholder="https://www.linkedin.com/in/…"
              value={form.linkedinUrl}
              onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
            />
          </div>
        </div>

        <div className="admin-form-group">
          <label>Other links</label>
          <span className="admin-subtext">Medium, X, Behance, a talk… shown next to GitHub on the Recruiter page.</span>
          {form.links.map((link, i) => (
            <div className="admin-inline-row" key={i}>
              <input
                type="text"
                aria-label={`Link ${i + 1} label`}
                placeholder="Label, e.g. Medium"
                value={link.label}
                onChange={(e) => setLink(i, "label", e.target.value)}
                style={{ flex: "0 1 200px" }}
              />
              <input
                type="text"
                inputMode="url"
                aria-label={`Link ${i + 1} URL`}
                placeholder="https://…"
                value={link.url}
                onChange={(e) => setLink(i, "url", e.target.value)}
              />
              <button
                type="button"
                className="admin-btn admin-btn--small admin-btn--danger"
                onClick={() => setForm({ ...form, links: form.links.filter((_, j) => j !== i) })}
              >
                Remove
              </button>
            </div>
          ))}
          <div>
            <button
              type="button"
              className="admin-btn admin-btn--small admin-btn--secondary"
              onClick={() => setForm({ ...form, links: [...form.links, { label: "", url: "" }] })}
            >
              + Add link
            </button>
          </div>
        </div>

        {invalid.length > 0 && (
          <p className="admin-field-error">
            Check {invalid.map(([name]) => name).join(", ")}: links must start with https:// (or be an uploaded file).
          </p>
        )}

        <div className="admin-form-actions">
          <button
            type="submit"
            className="admin-btn admin-btn--primary"
            disabled={!changed || invalid.length > 0 || uploading || status.state === "saving"}
          >
            {status.state === "saving" ? "Saving…" : "Save links"}
          </button>
          {changed && status.state !== "saving" && <span className="admin-subtext">Unsaved changes</span>}
          <SaveMessage status={status} />
        </div>
      </form>
    </div>
  );
}

const EMPTY_EDU = { year: "", institution: "", degree: "", description: "" };

function EducationFields({ value, onChange, idPrefix }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });
  return (
    <div className="admin-form-grid">
      <div className="admin-form-group">
        <label htmlFor={`${idPrefix}-year`}>Years</label>
        <input id={`${idPrefix}-year`} type="text" value={value.year} onChange={set("year")} placeholder="2025 - 2027" required />
      </div>
      <div className="admin-form-group">
        <label htmlFor={`${idPrefix}-inst`}>Institution</label>
        <input id={`${idPrefix}-inst`} type="text" value={value.institution} onChange={set("institution")} placeholder="IIT Patna" required />
      </div>
      <div className="admin-form-group">
        <label htmlFor={`${idPrefix}-deg`}>Degree / program</label>
        <input id={`${idPrefix}-deg`} type="text" value={value.degree} onChange={set("degree")} placeholder="BS in AI/ML" required />
      </div>
      <div className="admin-form-group">
        <label htmlFor={`${idPrefix}-desc`}>Description</label>
        <input id={`${idPrefix}-desc`} type="text" value={value.description} onChange={set("description")} placeholder="Focus area" />
      </div>
    </div>
  );
}

function EducationCard() {
  const { education, addEducation, updateEducation, deleteEducation } = usePortfolioData();
  const [newEdu, setNewEdu] = useState(EMPTY_EDU);
  const [editing, setEditing] = useState(null); // { id, ...fields }
  const [status, run] = useSaveStatus();

  const add = async (e) => {
    e.preventDefault();
    if (await run(() => addEducation(newEdu))) setNewEdu(EMPTY_EDU);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    const { id, ...fields } = editing;
    if (await run(() => updateEducation(id, fields))) setEditing(null);
  };

  const remove = (edu) => {
    if (confirm(`Delete “${edu.institution}” from your education? This updates the live site.`)) {
      run(() => deleteEducation(edu.id));
    }
  };

  return (
    <div className="admin-card">
      <h4>Education</h4>
      <SaveMessage status={status} />

      <ul className="admin-edu-list">
        {education.map((edu) =>
          editing?.id === edu.id ? (
            <li key={edu.id} className="admin-edu-item admin-edu-item--editing">
              <form onSubmit={saveEdit} className="admin-form">
                <EducationFields value={editing} onChange={setEditing} idPrefix={`edu-${edu.id}`} />
                <div className="admin-form-actions">
                  <button type="submit" className="admin-btn admin-btn--primary admin-btn--small" disabled={status.state === "saving"}>
                    Save
                  </button>
                  <button type="button" className="admin-btn admin-btn--secondary admin-btn--small" onClick={() => setEditing(null)}>
                    Cancel
                  </button>
                </div>
              </form>
            </li>
          ) : (
            <li key={edu.id} className="admin-edu-item">
              <span className="admin-edu-item__year">{edu.year}</span>
              <div className="admin-edu-item__body">
                <strong>{edu.institution}</strong>
                <span className="admin-subtext">{edu.degree}</span>
                {edu.description && <span className="admin-subtext">{edu.description}</span>}
              </div>
              <div className="admin-action-btns">
                <button
                  type="button"
                  className="admin-btn admin-btn--small admin-btn--secondary"
                  onClick={() => setEditing({ ...EMPTY_EDU, ...edu })}
                >
                  Edit
                </button>
                <button type="button" className="admin-btn admin-btn--small admin-btn--danger" onClick={() => remove(edu)}>
                  Delete
                </button>
              </div>
            </li>
          )
        )}
        {education.length === 0 && <li className="admin-subtext">No education entries yet.</li>}
      </ul>

      <form onSubmit={add} className="admin-form admin-edu-add">
        <p className="admin-edu-add__title">Add an entry</p>
        <EducationFields value={newEdu} onChange={setNewEdu} idPrefix="edu-new" />
        <div>
          <button type="submit" className="admin-btn admin-btn--secondary" disabled={status.state === "saving"}>
            + Add education
          </button>
        </div>
      </form>
    </div>
  );
}

function DangerZone() {
  const { resetAllData } = usePortfolioData();
  const reset = () => {
    const answer = prompt(
      "This replaces ALL live content (blogs, case studies, projects, profile) with the starter defaults. Type RESET to confirm."
    );
    if (answer === "RESET") resetAllData();
  };
  return (
    <div className="admin-card admin-danger-zone">
      <h4>Danger zone</h4>
      <p className="admin-subtext">Wipes every blog, case study and project on the live site and restores the starter content.</p>
      <button type="button" className="admin-btn admin-btn--danger" onClick={reset}>
        Reset everything to defaults…
      </button>
    </div>
  );
}

export default function ProfileTab() {
  return (
    <div className="admin-tab">
      <div className="admin-tab-header">
        <div>
          <h3>Profile, links &amp; education</h3>
          <p>Everything here updates the live site as soon as you save.</p>
        </div>
      </div>
      <div className="admin-stack">
        <ProfileCard />
        <LinksCard />
        <EducationCard />
        <DangerZone />
      </div>
    </div>
  );
}
