import { useState } from "react";
import { usePortfolioData } from "../../../context/PortfolioDataContext";
import { SaveMessage } from "../components/SaveStatus";
import { useSaveStatus } from "../components/useSaveStatus";

const EMPTY = { role: "", company: "", period: "", location: "", description: "", highlights: "" };

/** The form keeps highlights as one-per-line text; the saved data keeps a list. */
const toForm = (item) => ({ ...EMPTY, ...item, highlights: (item.highlights || []).join("\n") });
const fromForm = (form) => ({
  role: form.role.trim(),
  company: form.company.trim(),
  period: form.period.trim(),
  location: form.location.trim(),
  description: form.description.trim(),
  highlights: form.highlights.split("\n").map((h) => h.replace(/^[-•*]\s*/, "").trim()).filter(Boolean),
});

function ExperienceFields({ value, onChange, idPrefix }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });
  return (
    <>
      <div className="admin-form-grid">
        <div className="admin-form-group">
          <label htmlFor={`${idPrefix}-role`}>Role / title</label>
          <input id={`${idPrefix}-role`} type="text" value={value.role} onChange={set("role")} placeholder="Software Engineering Intern" required />
        </div>
        <div className="admin-form-group">
          <label htmlFor={`${idPrefix}-company`}>Company / organisation</label>
          <input id={`${idPrefix}-company`} type="text" value={value.company} onChange={set("company")} placeholder="Sheriyans Coding School" required />
        </div>
        <div className="admin-form-group">
          <label htmlFor={`${idPrefix}-period`}>Dates</label>
          <input id={`${idPrefix}-period`} type="text" value={value.period} onChange={set("period")} placeholder="Jun 2025 – Aug 2025" required />
        </div>
        <div className="admin-form-group">
          <label htmlFor={`${idPrefix}-location`}>Location / type (optional)</label>
          <input id={`${idPrefix}-location`} type="text" value={value.location} onChange={set("location")} placeholder="Remote · Internship" />
        </div>
      </div>
      <div className="admin-form-group">
        <label htmlFor={`${idPrefix}-desc`}>Summary (optional)</label>
        <textarea id={`${idPrefix}-desc`} rows={2} value={value.description} onChange={set("description")} placeholder="One or two lines on what the team does and your part in it." />
      </div>
      <div className="admin-form-group">
        <label htmlFor={`${idPrefix}-hl`}>Highlights (optional, one per line)</label>
        <textarea
          id={`${idPrefix}-hl`}
          rows={4}
          value={value.highlights}
          onChange={set("highlights")}
          placeholder={"Built the onboarding flow used by 2,000+ students\nCut page load time by 40%"}
        />
      </div>
    </>
  );
}

export default function ExperienceTab() {
  const { experience = [], addExperience, updateExperience, deleteExperience, moveExperience } = usePortfolioData();
  const [newItem, setNewItem] = useState(EMPTY);
  const [editing, setEditing] = useState(null); // { id, ...form fields }
  const [status, run] = useSaveStatus();
  const busy = status.state === "saving";

  const add = async (e) => {
    e.preventDefault();
    if (await run(() => addExperience(fromForm(newItem)))) setNewItem(EMPTY);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (await run(() => updateExperience(editing.id, fromForm(editing)))) setEditing(null);
  };

  const remove = (item) => {
    if (confirm(`Delete “${item.role} at ${item.company}”? This updates the live site.`)) {
      run(() => deleteExperience(item.id));
    }
  };

  return (
    <div className="admin-tab">
      <div className="admin-tab-header">
        <div>
          <h3>Experience</h3>
          <p>Jobs, internships and freelance work. Shown in an Experience section on the Recruiter page, in this order.</p>
        </div>
      </div>

      <div className="admin-stack">
        <div className="admin-card">
          <h4>Your experience</h4>
          <SaveMessage status={status} />
          <ul className="admin-edu-list">
            {experience.map((item, i) =>
              editing?.id === item.id ? (
                <li key={item.id} className="admin-edu-item admin-edu-item--editing">
                  <form onSubmit={saveEdit} className="admin-form">
                    <ExperienceFields value={editing} onChange={setEditing} idPrefix={`xp-${item.id}`} />
                    <div className="admin-form-actions">
                      <button type="submit" className="admin-btn admin-btn--primary admin-btn--small" disabled={busy}>
                        Save
                      </button>
                      <button type="button" className="admin-btn admin-btn--secondary admin-btn--small" onClick={() => setEditing(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                </li>
              ) : (
                <li key={item.id} className="admin-edu-item">
                  <span className="admin-edu-item__year">{item.period}</span>
                  <div className="admin-edu-item__body">
                    <strong>{item.role}</strong>
                    <span className="admin-subtext">
                      {item.company}
                      {item.location && ` · ${item.location}`}
                    </span>
                    {item.highlights.length > 0 && (
                      <span className="admin-subtext">{item.highlights.length} highlight{item.highlights.length === 1 ? "" : "s"}</span>
                    )}
                  </div>
                  <div className="admin-action-btns">
                    <button
                      type="button"
                      className="admin-btn admin-btn--small admin-btn--secondary"
                      onClick={() => run(() => moveExperience(item.id, -1))}
                      disabled={i === 0 || busy}
                      aria-label={`Move ${item.role} up`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--small admin-btn--secondary"
                      onClick={() => run(() => moveExperience(item.id, 1))}
                      disabled={i === experience.length - 1 || busy}
                      aria-label={`Move ${item.role} down`}
                    >
                      ↓
                    </button>
                    <button type="button" className="admin-btn admin-btn--small admin-btn--secondary" onClick={() => setEditing({ id: item.id, ...toForm(item) })}>
                      Edit
                    </button>
                    <button type="button" className="admin-btn admin-btn--small admin-btn--danger" onClick={() => remove(item)}>
                      Delete
                    </button>
                  </div>
                </li>
              )
            )}
            {experience.length === 0 && (
              <li className="admin-subtext">No experience yet. The section stays hidden on the site until you add one.</li>
            )}
          </ul>

          <form onSubmit={add} className="admin-form admin-edu-add">
            <p className="admin-edu-add__title">Add experience (goes to the top)</p>
            <ExperienceFields value={newItem} onChange={setNewItem} idPrefix="xp-new" />
            <div>
              <button type="submit" className="admin-btn admin-btn--secondary" disabled={busy}>
                + Add experience
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
