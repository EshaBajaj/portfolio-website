import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { submitContactForm } from "../../lib/submitContactForm";
import { resolveMediaUrl } from "../../lib/portfolioApi";
import { usePortfolioData } from "../../context/PortfolioDataContext";
import PhotoGallery from "../../components/PhotoGallery";
import { resolvePageImage } from "../../lib/pageImages";
import "./Recruiter.css";
import { usePageMeta } from "../../lib/seo";

const DEFAULT_RESUME =
  "https://drive.google.com/file/d/1CFY7JI-fQ7FN015Gq3GoLCFSd-SQ0xf4/view?usp=sharing";
const GITHUB_URL = "https://github.com/eshabajaj";

const TOOLKIT = [
  { group: "Languages", items: ["JavaScript (ES6+)", "Python", "HTML", "CSS"] },
  { group: "Frontend", items: ["React", "Vite", "Tailwind CSS", "Responsive UI"] },
  { group: "Backend & data", items: ["Node.js", "REST APIs", "Supabase / PostgreSQL", "SQLite"] },
  { group: "Tools", items: ["Git & GitHub", "Postman", "n8n automation", "Figma"] },
];

const BUILDS = ["full-stack products", "systems & memory tools", "AI/ML experiments", "clean, tested APIs"];

/** Cycles through what I build; stays on the first item when reduced motion is on. */
function RotatingWord({ words }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % words.length), 2400);
    return () => clearInterval(timer);
  }, [words.length]);
  return (
    <span className="rc-rotate" aria-live="off">
      <span key={index} className="rc-rotate__word">{words[index]}</span>
    </span>
  );
}

const EMPTY_FORM = { name: "", email: "", service: "", message: "" };

function ProjectEntry({ project, index }) {
  const number = String(index + 1).padStart(2, "0");
  const arch = project.architecture;

  return (
    <article className="rc-project" aria-label={`${number}, ${project.title}`}>
      <a
        className="rc-project__media"
        href={project.href || project.github || undefined}
        target="_blank"
        rel="noreferrer"
        tabIndex={-1}
        aria-hidden="true"
      >
        {project.image ? (
          <img src={resolveMediaUrl(project.image)} alt="" loading="lazy" />
        ) : (
          <span className="rc-project__placeholder">{project.domain || project.title}</span>
        )}
      </a>

      <div className="rc-project__body">
        <p className="rc-meta">
          {number} — {project.category}
        </p>
        <h3 className="rc-project__title">{project.title}</h3>
        <p className="rc-project__desc">{project.description}</p>

        {project.tags?.length > 0 && <p className="rc-project__stack">{project.tags.join(" · ")}</p>}

        <div className="rc-project__links">
          {project.href && (
            <a href={project.href} target="_blank" rel="noreferrer">
              Live site <span aria-hidden="true">↗</span>
            </a>
          )}
          {project.github && (
            <a href={project.github} target="_blank" rel="noreferrer">
              Source <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>

        {arch && (
          <details className="rc-project__arch">
            <summary>How it&apos;s built</summary>
            {arch.overview && <p>{arch.overview}</p>}
            {arch.stackDetails?.length > 0 && (
              <dl>
                {arch.stackDetails.map((d) => (
                  <div key={d.label}>
                    <dt>{d.label}</dt>
                    <dd>{d.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {arch.challenges?.length > 0 && (
              <>
                <p className="rc-meta">Problems solved</p>
                <ul>
                  {arch.challenges.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </>
            )}
          </details>
        )}
      </div>
    </article>
  );
}

export default function RecruiterHome() {
  const { projects = [], profile = {}, education = [], experience = [], photos = [] } = usePortfolioData();
  const hasPhotos = photos.some((p) => p.page === "recruiter");
  const heroPhoto = resolvePageImage(profile, "recruiterHero");
  usePageMeta({
    title: "Projects, Skills & Résumé",
    description: "Esha Bajaj's engineering portfolio: full-stack projects, toolkit, education at IIT Patna and PW Institute of Innovation, and résumé. Open to internships and full-time roles.",
    path: "/recruiter",
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState(null);

  const resumeUrl = resolveMediaUrl(profile.resumeUrl || DEFAULT_RESUME);
  const email = profile.email || "eshabajaj1626@gmail.com";
  // Links are edited in admin (Profile → Links & résumé).
  const socialLinks = [
    { label: "GitHub", url: profile.githubUrl ?? GITHUB_URL },
    { label: "LinkedIn", url: profile.linkedinUrl },
    ...(Array.isArray(profile.links) ? profile.links : []),
  ].filter((link) => link.label && link.url);
  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "sending", message: "Sending…" });
    const result = await submitContactForm(form);
    if (result.ok) {
      setStatus({ type: "success", message: "Thanks — your message is on its way. I'll reply by email." });
      setForm(EMPTY_FORM);
    } else {
      setStatus({ type: "error", message: result.message, mailtoUrl: result.mailtoUrl });
    }
  };

  const closeMenu = () => setMenuOpen(false);
  const openSourceCount = projects.filter((pr) => /open source/i.test(pr.category || "")).length;

  const trackRef = useRef(null);
  const scrollProjects = (dir) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector(".rc-project");
    const step = card ? card.getBoundingClientRect().width + 20 : track.clientWidth;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: dir * step, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div className="rc">
      <header className="rc-nav">
        <div className="rc-nav__inner">
          <Link to="/" className="rc-nav__name">
            {profile.name || "Esha Bajaj"}
          </Link>
          <button
            type="button"
            className={`rc-nav__toggle ${menuOpen ? "is-open" : ""}`}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span />
            <span />
          </button>
          <nav className={`rc-nav__links ${menuOpen ? "is-open" : ""}`} aria-label="Sections">
            {experience.length > 0 && <a href="#experience" onClick={closeMenu}>Experience</a>}
            <a href="#work" onClick={closeMenu}>Work</a>
            <a href="#toolkit" onClick={closeMenu}>Toolkit</a>
            <a href="#education" onClick={closeMenu}>Education</a>
            <a href="#contact" onClick={closeMenu}>Contact</a>
            <a href={resumeUrl} target="_blank" rel="noreferrer" className="rc-nav__resume" onClick={closeMenu}>
              Resume
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className="rc-section rc-hero" id="about" style={heroPhoto.style}>
          <div className="rc-hero__text">
            <p className="rc-status">
              <span className="rc-status__dot" aria-hidden="true" />
              Open to internships &amp; full-time roles
            </p>
            <h1 className="rc-hero__name">{profile.name || "Esha Bajaj"}</h1>
            <p className="rc-hero__tagline">
              {profile.roleTitle || "Software Engineer & Student"} building <RotatingWord words={BUILDS} />
            </p>
            <p className="rc-hero__bio">{profile.bio}</p>

            <dl className="rc-facts">
              {education[0] && (
                <div>
                  <dt>Studying</dt>
                  <dd>{education[0].degree}, {education[0].institution}</dd>
                </div>
              )}
              {education[1] && (
                <div>
                  <dt>Building at</dt>
                  <dd>{education[1].institution}</dd>
                </div>
              )}
              <div>
                <dt>Focus</dt>
                <dd>Full-stack products, systems tooling, applied ML</dd>
              </div>
            </dl>

            <div className="rc-hero__actions">
              <a className="rc-btn rc-btn--primary" href={resumeUrl} target="_blank" rel="noreferrer">
                View Resume <span aria-hidden="true">↗</span>
              </a>
              <a className="rc-btn" href={`mailto:${email}`}>
                Email me
              </a>
              {socialLinks.map((link) => (
                <a key={link.label + link.url} className="rc-link" href={resolveMediaUrl(link.url)} target="_blank" rel="noreferrer me">
                  {link.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </div>

          <figure className="rc-hero__photo">
            <img src={heroPhoto.src} alt={heroPhoto.alt} />
            {heroPhoto.caption && <figcaption>{heroPhoto.caption}</figcaption>}
          </figure>
        </section>

        <section className="rc-section rc-stats" aria-label="At a glance">
          <div>
            <strong>{String(projects.length).padStart(2, "0")}</strong>
            <span>projects shipped</span>
          </div>
          <div>
            <strong>{String(education.length).padStart(2, "0")}</strong>
            <span>programs, incl. IIT Patna</span>
          </div>
          <div>
            <strong>{String(openSourceCount).padStart(2, "0")}</strong>
            <span>open-source {openSourceCount === 1 ? "contribution" : "contributions"}</span>
          </div>
          <div>
            <strong>{String(new Set(projects.flatMap((pr) => pr.tags || [])).size).padStart(2, "0")}</strong>
            <span>technologies across projects</span>
          </div>
        </section>

        {experience.length > 0 && (
          <section className="rc-section" id="experience">
            <div className="rc-section__head">
              <h2>Experience</h2>
            </div>
            <ol className="rc-edu rc-exp">
              {experience.map((x) => (
                <li key={x.id}>
                  <p className="rc-meta rc-edu__year">{x.period}</p>
                  <div>
                    <h3>{x.role}</h3>
                    <p className="rc-edu__degree">
                      {x.company}
                      {x.location && <span className="rc-exp__location"> · {x.location}</span>}
                    </p>
                    {x.description && <p className="rc-edu__desc">{x.description}</p>}
                    {x.highlights.length > 0 && (
                      <ul className="rc-exp__highlights">
                        {x.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="rc-section" id="work">
          <div className="rc-section__head">
            <h2>Selected work</h2>
            <div className="rc-section__tools">
              <p className="rc-meta">{String(projects.length).padStart(2, "0")} projects</p>
              <button type="button" className="rc-arrow" onClick={() => scrollProjects(-1)} aria-label="Previous projects">
                ←
              </button>
              <button type="button" className="rc-arrow" onClick={() => scrollProjects(1)} aria-label="Next projects">
                →
              </button>
            </div>
          </div>
          <div className="rc-projects" ref={trackRef} tabIndex={0} aria-label="Projects, scroll sideways">
            {projects.map((p, i) => (
              <ProjectEntry key={p.id} project={p} index={i} />
            ))}
          </div>
        </section>

        <section className="rc-section" id="toolkit">
          <div className="rc-section__head">
            <h2>Toolkit</h2>
            <p className="rc-meta">What I use day to day</p>
          </div>
          <dl className="rc-toolkit">
            {TOOLKIT.map((t) => (
              <div key={t.group}>
                <dt>{t.group}</dt>
                {t.items.map((item) => (
                  <dd key={item}>{item}</dd>
                ))}
              </div>
            ))}
          </dl>
        </section>

        <section className="rc-section" id="education">
          <div className="rc-section__head">
            <h2>Education</h2>
          </div>
          <ol className="rc-edu">
            {education.map((e) => (
              <li key={e.id}>
                <p className="rc-meta rc-edu__year">{e.year}</p>
                <div>
                  <h3>{e.institution}</h3>
                  <p className="rc-edu__degree">{e.degree}</p>
                  {e.description && <p className="rc-edu__desc">{e.description}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>

        {hasPhotos && (
          <section className="rc-section" id="photos">
            <div className="rc-section__head">
              <h2>Beyond the code</h2>
            </div>
            <PhotoGallery page="recruiter" className="rc-gallery" />
          </section>
        )}

        <section className="rc-section rc-contact" id="contact">
          <div className="rc-contact__intro">
            <h2>Get in touch</h2>
            <p>
              Open to full-time roles, internships and project work. The form reaches my inbox, or write to me
              directly.
            </p>
            <a className="rc-link rc-contact__email" href={`mailto:${email}`}>
              {email}
            </a>
          </div>

          <form className="rc-form" onSubmit={handleSubmit}>
            <div className="rc-form__row">
              <label>
                <span>Name</span>
                <input type="text" autoComplete="name" required value={form.name} onChange={update("name")} />
              </label>
              <label>
                <span>Email</span>
                <input type="email" autoComplete="email" required value={form.email} onChange={update("email")} />
              </label>
            </div>
            <label>
              <span>Regarding</span>
              <select value={form.service} onChange={update("service")}>
                <option value="">Choose one (optional)</option>
                <option value="Full-time opportunity">Full-time role</option>
                <option value="Internship">Internship</option>
                <option value="Freelance / project">Freelance or project</option>
                <option value="Collaboration">Collaboration</option>
                <option value="Other">Something else</option>
              </select>
            </label>
            <label>
              <span>Message</span>
              <textarea rows={5} required value={form.message} onChange={update("message")} />
            </label>
            <div className="rc-form__footer">
              <button type="submit" className="rc-btn rc-btn--primary" disabled={status?.type === "sending"}>
                {status?.type === "sending" ? "Sending…" : "Send message"}
              </button>
              <p className={`rc-form__status ${status ? `is-${status.type}` : ""}`} role="status" aria-live="polite">
                {status?.message}
                {status?.mailtoUrl && (
                  <>
                    {" "}
                    <a href={status.mailtoUrl}>Send it from your email app instead.</a>
                  </>
                )}
              </p>
            </div>
          </form>
        </section>
      </main>

      <footer className="rc-footer">
        <p>© {new Date().getFullYear()} {profile.name || "Esha Bajaj"}</p>
        <Link to="/">← Back to profiles</Link>
      </footer>
    </div>
  );
}
