/**
 * One shape for articles/explorations whether they come from older snake_case
 * rows (migrated from Supabase), older localStorage entries, or the admin forms.
 */
import { slugify } from "../components/Reader/headings";

export const THREADS = ["Gen AI", "Development", "UX", "Data", "Strategy", "Tools"];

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
    // Explorations have no free-text date; derive it so edits to publishedAt show up.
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

/** Bring articles/explorations in the shared document to one shape. */
export function normalizePortfolioData(data) {
  return {
    ...data,
    articles: (data.articles || []).map(normalizeArticle),
    explorations: (data.explorations || []).map(normalizeExploration),
  };
}

const CATEGORY_THREAD = {
  "PRDs & Case Studies": "Strategy",
  "PRDs & BRDs": "Strategy",
  "Rabbit Hole": "Development",
  Experiments: "Gen AI",
  "Desk Notes": "Tools",
};

/** Board thread for an exploration: explicit value, else a guess from tags/category. */
export function threadFor(item) {
  if (THREADS.includes(item.thread)) return item.thread;
  const tags = (item.tags || []).join(" ").toLowerCase();
  if (/\b(ai|llm|rag|gpt|agent|genai|ml)\b/.test(tags)) return "Gen AI";
  if (/\b(ux|ui|design|research|figma)\b/.test(tags)) return "UX";
  if (/\b(data|sql|analytics|metrics)\b/.test(tags)) return "Data";
  return CATEGORY_THREAD[item.category] || "Strategy";
}
