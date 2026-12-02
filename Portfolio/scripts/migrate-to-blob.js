// One-time copy of the local portfolio (server/data/portfolio.sqlite + media/) into the
// Vercel Blob store the live site uses. Needs BLOB_READ_WRITE_TOKEN in .env
// (Vercel dashboard > Storage > your Blob store > .env.local tab).
//
//   npm run migrate:blob            # refuses if the live site already has data
//   npm run migrate:blob -- --force # overwrite live data with your local copy
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";
import { DatabaseSync } from "node:sqlite";
import { get, put } from "@vercel/blob";

if (existsSync(resolve(".env"))) process.loadEnvFile(resolve(".env"));
if (!process.env.BLOB_READ_WRITE_TOKEN) {
  console.error("Add BLOB_READ_WRITE_TOKEN to Portfolio/.env first (from your Vercel Blob store).");
  process.exit(1);
}

const DATABASE_PATH = resolve(process.env.DATABASE_PATH || "server/data/portfolio.sqlite");
const MEDIA_DIRECTORY = resolve(process.env.MEDIA_PATH || "server/data/media");
const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", pdf: "application/pdf" };

const database = new DatabaseSync(DATABASE_PATH, { readOnly: true });
const row = database.prepare("SELECT payload, initialized FROM portfolio_data WHERE id = 1").get();
database.close();
if (!row?.initialized) {
  console.error("The local database has no saved data to migrate.");
  process.exit(1);
}

const existing = await get("portfolio/data.json", { access: "private", useCache: false });
if (existing && !process.argv.includes("--force")) {
  console.error("The live Blob store already has portfolio data. Re-run with --force to overwrite it.");
  process.exit(1);
}

const names = new Set([...row.payload.matchAll(/\/media\/([\w-]+\.(\w+))/g)].map((m) => m[1]));
for (const name of names) {
  const file = join(MEDIA_DIRECTORY, name);
  if (!existsSync(file)) {
    console.warn(`Missing local image, skipped: /media/${name}`);
    continue;
  }
  await put(`media/${name}`, readFileSync(file), {
    access: "private",
    contentType: TYPES[name.split(".").pop()],
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 31536000,
  });
  console.log(`Uploaded /media/${name}`);
}

await put("portfolio/data.json", row.payload, {
  access: "private",
  contentType: "application/json",
  addRandomSuffix: false,
  allowOverwrite: true,
  cacheControlMaxAge: 60,
});
console.log("Uploaded portfolio data. The live site now shows your local content.");
