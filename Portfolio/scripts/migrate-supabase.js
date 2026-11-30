import { Buffer } from "node:buffer";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import process from "node:process";
import { DatabaseSync } from "node:sqlite";
import {
  DEFAULT_ARTICLES,
  DEFAULT_EDUCATION,
  DEFAULT_EXPLORATIONS,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
} from "../src/lib/portfolioStorage.js";

for (const file of [".env.local", ".env"]) {
  if (existsSync(resolve(file))) process.loadEnvFile(resolve(file));
}

const SUPABASE_URL = process.env.VITE_SUPABASE_URL?.replace(/\/+$/, "");
const SUPABASE_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const DATABASE_PATH = resolve(process.env.DATABASE_PATH || "server/data/portfolio.sqlite");
const MEDIA_DIRECTORY = resolve(process.env.MEDIA_PATH || "server/data/media");
const PAGE_SIZE = 500;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const TRUSTED_IMAGE_HOSTS = [
  "encrypted-tbn0.gstatic.com",
  "images.unsplash.com",
];
const IMAGE_EXTENSIONS = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
  ["image/avif", "avif"],
]);

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error(
    "Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local before migrating."
  );
}

async function fetchSupabaseArticles() {
  const articles = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const url = new URL("/rest/v1/blogs", SUPABASE_URL);
    url.searchParams.set("select", "*");
    url.searchParams.set("order", "created_at.desc");
    const response = await fetch(url, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Range-Unit": "items",
        Range: `${offset}-${offset + PAGE_SIZE - 1}`,
      },
    });
    if (!response.ok) {
      throw new Error(`Supabase returned an error while reading blogs (HTTP ${response.status}).`);
    }
    const page = await response.json();
    if (!Array.isArray(page)) {
      throw new Error("Supabase returned an unexpected blogs response.");
    }
    articles.push(...page);
    if (page.length < PAGE_SIZE) return articles;
  }
}

function isTrustedImageHost(hostname) {
  return hostname.endsWith(".supabase.co") ||
    hostname.endsWith(".pinimg.com") ||
    TRUSTED_IMAGE_HOSTS.includes(hostname);
}

async function fetchTrustedImage(initialUrl) {
  let url = initialUrl;
  for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location || redirectCount === 3) {
        throw new Error("A blog image redirected too many times to migrate.");
      }
      url = new URL(location, url);
      if (url.protocol !== "https:" || !isTrustedImageHost(url.hostname)) {
        throw new Error("A blog image redirected to an unsupported host.");
      }
      continue;
    }
    return response;
  }
  throw new Error("A blog image could not be downloaded.");
}

async function importRemoteImage(imageUrl) {
  let url;
  try {
    url = new URL(imageUrl);
  } catch {
    throw new Error("A blog image URL is invalid.");
  }
  const isStorageUrl = url.hostname.endsWith(".supabase.co") &&
    /^\/storage\/v1\/object\/(?:public|sign)\//.test(url.pathname);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    !isTrustedImageHost(url.hostname) ||
    (url.hostname.endsWith(".supabase.co") && !isStorageUrl)
  ) {
    throw new Error("A blog image is not hosted on a supported public image service.");
  }

  const response = await fetchTrustedImage(url);
  if (!response.ok) {
    throw new Error(`Supabase Storage could not return a blog image (HTTP ${response.status}).`);
  }
  const contentType = (response.headers.get("content-type") || "").split(";")[0].toLowerCase();
  const extension = IMAGE_EXTENSIONS.get(contentType);
  if (!extension) {
    throw new Error("A blog image uses an unsupported format; supported formats are JPEG, PNG, WebP, GIF, and AVIF.");
  }
  const image = Buffer.from(await response.arrayBuffer());
  if (!image.length || image.length > MAX_IMAGE_BYTES) {
    throw new Error("A blog image is empty or exceeds the 15 MB migration limit.");
  }

  const filename = `${randomUUID()}.${extension}`;
  writeFileSync(resolve(MEDIA_DIRECTORY, filename), image, { flag: "wx" });
  return `/media/${filename}`;
}

const rows = await fetchSupabaseArticles();
if (rows.length === 0) {
  throw new Error("Supabase returned no blog posts; the local database was not changed.");
}

mkdirSync(dirname(DATABASE_PATH), { recursive: true });
mkdirSync(MEDIA_DIRECTORY, { recursive: true });
const database = new DatabaseSync(DATABASE_PATH);
database.exec(`
  CREATE TABLE IF NOT EXISTS portfolio_data (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    payload TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    initialized INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    expires_at INTEGER NOT NULL
  );
`);
const seed = {
  projects: DEFAULT_PROJECTS,
  articles: DEFAULT_ARTICLES,
  profile: DEFAULT_PROFILE,
  education: DEFAULT_EDUCATION,
  explorations: DEFAULT_EXPLORATIONS,
};
database.prepare(`
  INSERT OR IGNORE INTO portfolio_data (id, payload, updated_at, initialized)
  VALUES (1, ?, ?, 0)
`).run(JSON.stringify(seed), new Date().toISOString());

const articles = await Promise.all(rows.map(async (blog) => {
  const sourceImage = blog.image_url || blog.coverImage || "";
  const isRemoteImage = /^https:\/\//i.test(sourceImage);
  const coverImage = isRemoteImage ? await importRemoteImage(sourceImage) : sourceImage;
  return {
    id: String(blog.id),
    title: blog.title || "",
    subtitle: blog.subtitle || "",
    type: blog.category || blog.type || "Blogs",
    categoryLabel: blog.category || blog.type || "Blogs",
    date: blog.date || (blog.created_at
      ? new Date(blog.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })
      : "Recent"),
    readTime: blog.read_time || blog.readTime || "5 min read",
    coverImage,
    excerpt: blog.excerpt || blog.content?.slice(0, 120) || "",
    content: blog.content || "",
  };
}));

const current = database.prepare("SELECT payload FROM portfolio_data WHERE id = 1").get();
const data = { ...JSON.parse(current.payload), articles };
database.prepare(`
  UPDATE portfolio_data SET payload = ?, updated_at = ?, initialized = 1 WHERE id = 1
`).run(JSON.stringify(data), new Date().toISOString());
database.close();

console.info(`Migrated ${articles.length} blog posts into ${DATABASE_PATH}.`);
console.info(
  `Copied ${articles.filter((article) => article.coverImage.startsWith("/media/")).length} blog images into ${MEDIA_DIRECTORY}.`
);
