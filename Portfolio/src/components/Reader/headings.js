/** Shared heading-id logic so the TOC and the rendered article agree on anchors. */
export function slugify(text) {
  return (
    String(text)
      .toLowerCase()
      .replace(/[`*_~[\]()]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 60) || "section"
  );
}

export function createSlugger() {
  const seen = new Map();
  return (text) => {
    const base = slugify(text);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base}-${n}`;
  };
}

/** H2/H3 headings from markdown, skipping fenced code blocks. */
export function extractHeadings(markdown = "") {
  const slug = createSlugger();
  const out = [];
  let inFence = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (inFence) continue;
    const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const text = m[2].replace(/[*_`~]/g, "");
    const id = slug(text);
    if (m[1].length === 2 || m[1].length === 3) out.push({ id, text, level: m[1].length });
  }
  return out;
}

function shortLabel(text, words = 6) {
  const parts = text.replace(/\s+/g, " ").trim().split(" ");
  return parts.length > words ? `${parts.slice(0, words).join(" ")}…` : parts.join(" ");
}

/**
 * Sections for the table of contents, read from the rendered article.
 * Uses real h2/h3 headings when there are at least two; otherwise marks evenly
 * spaced paragraphs as "parts" so posts without headings still get a scrollspy.
 */
export function collectSections(container) {
  if (!container) return [];

  const headings = [...container.querySelectorAll("h2[id], h3[id]")];
  if (headings.length >= 2) {
    return headings.map((h) => ({ id: h.id, text: h.textContent, level: h.tagName === "H2" ? 2 : 3 }));
  }

  const blocks = [...container.children].filter(
    (el) => /^(P|BLOCKQUOTE|UL|OL)$/.test(el.tagName) && el.textContent.trim()
  );
  if (blocks.length < 6) return [];

  const count = Math.min(6, Math.max(3, Math.round(blocks.length / 6)));
  return Array.from({ length: count }, (_, i) => {
    const el = blocks[Math.round((i * blocks.length) / count)];
    if (!el.id) el.id = `part-${i + 1}`;
    el.classList.add("toc-part");
    return { id: el.id, text: shortLabel(el.textContent), level: 2 };
  });
}
