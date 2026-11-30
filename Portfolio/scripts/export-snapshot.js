// Copies the current portfolio data and uploaded images into public/ so a static host
// (e.g. Vercel, which doesn't run the API server) still shows the latest content.
// Run `npm run snapshot` after editing in admin, then commit and push.
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";
import { DatabaseSync } from "node:sqlite";

if (existsSync(resolve(".env"))) process.loadEnvFile(resolve(".env"));

const DATABASE_PATH = resolve(process.env.DATABASE_PATH || "server/data/portfolio.sqlite");
const MEDIA_DIRECTORY = resolve(process.env.MEDIA_PATH || "server/data/media");

const database = new DatabaseSync(DATABASE_PATH, { readOnly: true });
const row = database.prepare("SELECT payload, initialized, updated_at FROM portfolio_data WHERE id = 1").get();
database.close();

if (!row?.initialized) {
  console.error("The portfolio database has no saved data yet; nothing to export.");
  process.exit(1);
}

const data = JSON.parse(row.payload);
writeFileSync(
  resolve("public/portfolio-data.json"),
  JSON.stringify({ data, initialized: true, version: row.updated_at, snapshot: true })
);

// Copy only the images the data actually uses.
const used = new Set([...row.payload.matchAll(/\/media\/([\w-]+\.\w+)/g)].map((m) => m[1]));
const outDir = resolve("public/media");
mkdirSync(outDir, { recursive: true });
const available = new Set(existsSync(MEDIA_DIRECTORY) ? readdirSync(MEDIA_DIRECTORY) : []);
let copied = 0;
for (const name of used) {
  if (!available.has(name)) {
    console.warn(`Missing image: /media/${name}`);
    continue;
  }
  copyFileSync(join(MEDIA_DIRECTORY, name), join(outDir, name));
  copied += 1;
}

console.log(`Exported data (saved ${row.updated_at}) and ${copied} image(s) to public/.`);
