/**
 * One shape for articles/explorations whether they come from older snake_case
 * rows (migrated from Supabase), older localStorage entries, or the admin forms.
 */
import { slugify } from "../components/Reader/headings";

export const THREADS = ["Gen AI", "Development", "User Research", "Data Analysis", "Product Strategy", "Tools & Systems"];

function asList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return value.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

function displayDate(row) {
  if (row.date) return row.date;
  const iso = row.published_at || row.publishedAt || row.created_at;
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function normalizeArticle(row) {
  const content = row.content || "";
  return {
    id: String(row.id),
    slug: row.slug || "",
    title: row.title || "Untitled",
    subtitle: row.subtitle || "",
    type: row.category || row.type || "Blogs",
    date: displayDate(row),
    readTime: row.read_time || row.readTime || "",
    coverImage: row.image_url || row.coverImage || "",
    excerpt: row.excerpt || content.replace(/[#*_>`]/g, "").slice(0, 140),
    content,
    gallery: asList(row.gallery),
    links: asList(row.links),
    showToc: (row.show_toc ?? row.showToc) !== false,
    isPublished: (row.is_published ?? row.isPublished) !== false,
  };
}

export function normalizeExploration(row) {
  let links = asList(row.links);
  const legacyLink = row.link;
  if (links.length === 0 && legacyLink) {
    links = [{ label: row.link_text || row.linkText || "Open link", url: legacyLink }];
  }
  return {
    id: String(row.id),
    slug: row.slug || "",
    title: row.title || "Untitled",
    category: row.category || "",
    badgeLabel: row.badge_label || row.badgeLabel || "",
    thread: row.thread || "",
    coverImage: row.cover_image || row.coverImage || row.image || "",
    summary: row.summary || "",
    content: row.content || "",
    tags: asList(row.tags),
    accentColor: row.accent_color || row.accentColor || "",
    whyBuilt: row.why_built || row.whyBuilt || "",
    whatLearned: row.what_learned || row.whatLearned || "",
    gallery: asList(row.gallery),
    links,
    date: displayDate({ published_at: row.published_at || row.publishedAt, created_at: row.created_at }),
    publishedAt: row.published_at || row.publishedAt || "",
    showToc: (row.show_toc ?? row.showToc) !== false,
    isPublished: (row.is_published ?? row.isPublished) !== false,
  };
}

export function makeSlug(title, existing = []) {
  const base = slugify(title || "post");
  let slug = base;
  for (let n = 2; existing.includes(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export function normalizeExperience(row) {
  return {
    id: String(row.id),
    role: row.role || "",
    company: row.company || "",
    period: row.period || "",
    location: row.location || "",
    description: row.description || "",
    highlights: asList(row.highlights).map(String).filter((h) => h.trim()),
  };
}

export const PHOTO_PAGES = [
  { value: "recruiter", label: "Recruiter page" },
  { value: "writer", label: "Writer page" },
  { value: "explorer", label: "Explorer page" },
];

export function normalizePhoto(row) {
  return {
    id: String(row.id),
    page: PHOTO_PAGES.some((p) => p.value === row.page) ? row.page : "recruiter",
    url: row.url || "",
    caption: row.caption || "",
    alt: row.alt || "",
    // Optional display size in px (empty = the gallery's normal size) and crop/fit choice.
    width: Number(row.width) > 0 ? Math.round(Number(row.width)) : null,
    height: Number(row.height) > 0 ? Math.round(Number(row.height)) : null,
    fit: row.fit === "contain" || row.fit === "cover" ? row.fit : null,
  };
}

export function normalizePortfolioData(data) {
  return {
    ...data,
    articles: (data.articles || []).map(normalizeArticle),
    explorations: (data.explorations || []).map(normalizeExploration),
    // Older saved data has no experience or photos yet.
    experience: (Array.isArray(data.experience) ? data.experience : []).map(normalizeExperience),
    photos: (Array.isArray(data.photos) ? data.photos : []).map(normalizePhoto).filter((p) => p.url),
  };
}

const CATEGORY_THREAD = {
  "PRDs & Case Studies": "Product Strategy",
  "PRDs & BRDs": "Product Strategy",
  "Rabbit Hole": "Development",
  Experiments: "Gen AI",
  "Desk Notes": "Tools & Systems",
};

const THREAD_ALIASES = {
  UX: "User Research",
  "User research": "User Research",
  Data: "Data Analysis",
  "Data analysis": "Data Analysis",
  Strategy: "Product Strategy",
  Tools: "Tools & Systems",
};

export function threadFor(item) {
  const explicit = THREAD_ALIASES[item.thread] || item.thread;
  if (THREADS.includes(explicit)) return explicit;

  const tags = (item.tags || []).join(" ").toLowerCase();
  if (/\b(ai|llm|rag|gpt|agent|genai|ml)\b/.test(tags)) return "Gen AI";
  if (/\b(ux|ui|design|research|figma|user interview|usability)\b/.test(tags)) return "User Research";
  if (/\b(data|sql|analytics|metrics|analysis)\b/.test(tags)) return "Data Analysis";
  if (/\b(dev|development|api|browser|coding|prototype|engineering)\b/.test(tags)) return "Development";
  return CATEGORY_THREAD[item.category] || "Product Strategy";
}

/** Timestamp for ordering posts: publishedAt, else a "Sep 2026"-style date, else 0. */
export function postTime(item) {
  for (const value of [item.publishedAt, item.date]) {
    if (!value) continue;
    const t = Date.parse(/^\d{4}-\d{2}/.test(value) ? value : `1 ${value}`);
    if (!Number.isNaN(t)) return t;
  }
  return 0;
}

/** Newest first; posts with the same date keep their stored order. */
export function sortNewestFirst(items) {
  return items
    .map((item, i) => ({ item, i, t: postTime(item) }))
    .sort((a, b) => b.t - a.t || a.i - b.i)
    .map(({ item }) => item);
}
