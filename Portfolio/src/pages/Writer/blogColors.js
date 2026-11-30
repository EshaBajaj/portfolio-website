/** Flat poster palette for blog tiles; each post keeps the same colour on its page. */
export const TILE_COLORS = [
  { name: "pink", bg: "#f2879d", ink: "#2b1a1e" },
  { name: "mint", bg: "#8fd3c1", ink: "#14302a" },
  { name: "butter", bg: "#f1dd78", ink: "#3a2f08" },
  { name: "navy", bg: "#1f2a3c", ink: "#f6efe2" },
  { name: "powder", bg: "#cdebf7", ink: "#13324a" },
  { name: "coral", bg: "#f26b4c", ink: "#2d0f07" },
  { name: "blush", bg: "#f6dedd", ink: "#4a2025" },
  { name: "cream", bg: "#fbf4df", ink: "#2b2618" },
];

export function colorForPost(id) {
  const s = String(id ?? "");
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return TILE_COLORS[h % TILE_COLORS.length];
}

/** Neighbouring tiles never share a colour, but each post's own colour stays stable when possible. */
export function colorsForList(posts, columns = 4) {
  const used = [];
  return posts.map((p, i) => {
    const avoid = new Set([used[i - 1]?.name, used[i - columns]?.name]);
    let c = colorForPost(p.id);
    if (avoid.has(c.name)) {
      const start = TILE_COLORS.indexOf(c);
      for (let k = 1; k < TILE_COLORS.length; k++) {
        const next = TILE_COLORS[(start + k) % TILE_COLORS.length];
        if (!avoid.has(next.name)) {
          c = next;
          break;
        }
      }
    }
    used.push(c);
    return c;
  });
}
