import { defaultData, storage } from "./_lib.js";

const SITE_URL = "https://eshabajaj.vercel.app";

function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]);
}

function lastModified(item) {
  for (const value of [item.updatedAt, item.publishedAt, item.date]) {
    if (!value) continue;
    const time = Date.parse(/^\d{4}-\d{2}/.test(value) ? value : `1 ${value}`);
    if (!Number.isNaN(time)) return new Date(time).toISOString().slice(0, 10);
  }
  return null;
}

/** /sitemap.xml (see vercel.json): the main pages plus every published post and case study. */
export async function GET() {
  let data = defaultData();
  try {
    data = (await storage.readData())?.data || data;
  } catch (error) {
    console.error("Sitemap: could not read portfolio data", error);
  }

  const published = (items = []) => items.filter((item) => item.isPublished !== false);
  const entries = [
    { path: "/", priority: "1.0" },
    { path: "/recruiter", priority: "0.9" },
    { path: "/explorer", priority: "0.8" },
    { path: "/writer", priority: "0.8" },
    ...published(data.explorations).map((item) => ({
      path: `/explorer/${item.slug || item.id}`,
      lastmod: lastModified(item),
      priority: "0.7",
    })),
    ...published(data.articles).map((item) => ({
      path: `/writer/${item.slug || item.id}`,
      lastmod: lastModified(item),
      priority: "0.6",
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url><loc>${escapeXml(SITE_URL + encodeURI(e.path))}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}<priority>${e.priority}</priority></url>`).join("\n")}
</urlset>
`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
