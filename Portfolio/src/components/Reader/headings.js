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
