import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import process from "node:process";
import {
  DEFAULT_ARTICLES,
  DEFAULT_EDUCATION,
  DEFAULT_EXPERIENCE,
  DEFAULT_EXPLORATIONS,
  DEFAULT_PHOTOS,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
} from "../src/lib/portfolioStorage.js";

if (existsSync(resolve(".env"))) {
  process.loadEnvFile(resolve(".env"));
}

const PORT = Number(process.env.PORT || 5181);
const DATABASE_PATH = resolve(process.env.DATABASE_PATH || "server/data/portfolio.sqlite");
const MEDIA_DIRECTORY = resolve(process.env.MEDIA_PATH || "server/data/media");
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const SESSION_COOKIE = "portfolio_admin_session";
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const IMAGE_EXTENSIONS = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
  ["image/avif", "avif"],
  ["application/pdf", "pdf"], // résumé uploads
]);
const allowedOrigins = new Set(
  (process.env.FRONTEND_ORIGIN || "http://localhost:5180")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
);

if (!ADMIN_PASSWORD) {
  throw new Error("Set ADMIN_PASSWORD in the server environment before starting the API.");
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

const defaultData = {
  projects: DEFAULT_PROJECTS,
  articles: DEFAULT_ARTICLES,
  profile: DEFAULT_PROFILE,
  education: DEFAULT_EDUCATION,
  explorations: DEFAULT_EXPLORATIONS,
  experience: DEFAULT_EXPERIENCE,
  photos: DEFAULT_PHOTOS,
};

database.prepare(`
  INSERT OR IGNORE INTO portfolio_data (id, payload, updated_at, initialized)
  VALUES (1, ?, ?, 0)
`).run(JSON.stringify(defaultData), new Date().toISOString());

const dataQuery = database.prepare("SELECT payload, initialized, updated_at FROM portfolio_data WHERE id = 1");
const updateData = database.prepare(`
  UPDATE portfolio_data SET payload = ?, updated_at = ?, initialized = 1 WHERE id = 1
`);
const findSession = database.prepare(`
  SELECT expires_at FROM admin_sessions WHERE token_hash = ?
`);
const saveSession = database.prepare(`
  INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)
`);
const deleteSession = database.prepare("DELETE FROM admin_sessions WHERE token_hash = ?");
const removeExpiredSessions = database.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?");

const loginAttempts = new Map();

function sendJson(response, status, body, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers,
  });
  response.end(JSON.stringify(body));
}

function parseCookies(request) {
  return Object.fromEntries(
    (request.headers.cookie || "")
      .split(";")
      .map((part) => part.trim().split("="))
      .filter(([key, value]) => key && value)
      .map(([key, ...value]) => [key, decodeURIComponent(value.join("="))])
  );
}

function tokenHash(token) {
  return createHash("sha256").update(token).digest("hex");
}

function getSession(request) {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token) return null;

  const hash = tokenHash(token);
  const session = findSession.get(hash);
  if (!session || session.expires_at <= Date.now()) {
    deleteSession.run(hash);
    return null;
  }
  return hash;
}

function isAllowedOrigin(request) {
  const origin = request.headers.origin;
  return !origin || allowedOrigins.has(origin);
}

function isEqualSecret(candidate, secret) {
  const candidateBuffer = Buffer.from(candidate);
  const secretBuffer = Buffer.from(secret);
  return candidateBuffer.length === secretBuffer.length &&
    timingSafeEqual(candidateBuffer, secretBuffer);
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
      throw Object.assign(new Error("Request body is too large."), { status: 413 });
    }
  }
  try {
    return JSON.parse(body);
  } catch {
    throw Object.assign(new Error("Request body must be valid JSON."), { status: 400 });
  }
}

async function readBytes(request, maxBytes) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) {
      throw Object.assign(new Error("Image is too large."), { status: 413 });
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

function saveImage(bytes, contentType) {
  const extension = IMAGE_EXTENSIONS.get(contentType);
  if (!extension) {
    throw Object.assign(new Error("Only JPEG, PNG, WebP, GIF, and AVIF images, or PDFs, are supported."), {
      status: 415,
    });
  }
  if (bytes.length > MAX_IMAGE_BYTES) {
    throw Object.assign(new Error("Image is too large."), { status: 413 });
  }
  if (bytes.length === 0) {
    throw Object.assign(new Error("Image is empty."), { status: 400 });
  }
  if (extension === "pdf" && bytes.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw Object.assign(new Error("That file isn't a valid PDF."), { status: 415 });
  }
  const filename = `${randomUUID()}.${extension}`;
  writeFileSync(resolve(MEDIA_DIRECTORY, filename), bytes, { flag: "wx" });
  return { filename, contentType };
}

function requireAdminAndOrigin(request, response, corsHeaders) {
  if (!request.headers.origin || !allowedOrigins.has(request.headers.origin)) {
    sendJson(response, 403, { error: "A trusted frontend origin is required." }, corsHeaders);
    return false;
  }
  if (!getSession(request)) {
    sendJson(response, 401, { error: "Sign in to update portfolio data." }, corsHeaders);
    return false;
  }
  return true;
}

function validateData(payload) {
  const collections = ["projects", "articles", "education", "explorations"];
  return payload && typeof payload === "object" &&
    collections.every((key) => Array.isArray(payload[key])) &&
    // Added later, so older data may not have them; when present they must be lists.
    ["experience", "photos"].every((key) => payload[key] === undefined || Array.isArray(payload[key])) &&
    payload.profile && typeof payload.profile === "object" &&
    !Array.isArray(payload.profile);
}

function sessionCookie(value, maxAge) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure; SameSite=None" : "; SameSite=Lax";
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; HttpOnly; Path=/; Max-Age=${maxAge}${secure}`;
}

const server = createServer(async (request, response) => {
  const origin = request.headers.origin;
  const corsHeaders = {};

  if (origin && allowedOrigins.has(origin)) {
    corsHeaders["Access-Control-Allow-Origin"] = origin;
    corsHeaders["Access-Control-Allow-Credentials"] = "true";
    corsHeaders.Vary = "Origin";
  }

  if (request.method === "OPTIONS") {
    if (!isAllowedOrigin(request)) {
      sendJson(response, 403, { error: "Origin is not allowed." });
      return;
    }
    response.writeHead(204, {
      ...corsHeaders,
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, If-Match",
      "Access-Control-Max-Age": "600",
    });
    response.end();
    return;
  }

  try {
    if (!isAllowedOrigin(request)) {
      sendJson(response, 403, { error: "Origin is not allowed." });
      return;
    }

    const path = new URL(request.url, `http://${request.headers.host}`).pathname;

    const mediaMatch = path.match(/^\/media\/([a-f0-9-]+\.(?:jpg|png|webp|gif|avif|pdf))$/);
    if (request.method === "GET" && mediaMatch) {
      const filename = basename(mediaMatch[1]);
      const filePath = resolve(MEDIA_DIRECTORY, filename);
      if (!existsSync(filePath)) {
        sendJson(response, 404, { error: "Image not found." }, corsHeaders);
        return;
      }
      const extension = filename.slice(filename.lastIndexOf(".") + 1);
      const contentType = [...IMAGE_EXTENSIONS.entries()]
        .find(([, value]) => value === extension)?.[0];
      response.writeHead(200, {
        ...corsHeaders,
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      });
      response.end(readFileSync(filePath));
      return;
    }

    if (request.method === "GET" && path === "/api/health") {
      sendJson(response, 200, { ok: true }, corsHeaders);
      return;
    }

    if (request.method === "POST" && path === "/api/auth/login") {
      if (!origin || !allowedOrigins.has(origin)) {
        sendJson(response, 403, { error: "A trusted frontend origin is required." }, corsHeaders);
        return;
      }
      const address = request.socket.remoteAddress || "unknown";
      const attempts = loginAttempts.get(address) || { count: 0, startedAt: Date.now() };
      if (Date.now() - attempts.startedAt > 15 * 60 * 1000) {
        attempts.count = 0;
        attempts.startedAt = Date.now();
      }
      if (attempts.count >= 10) {
        sendJson(response, 429, { error: "Too many sign-in attempts. Try again later." }, corsHeaders);
        return;
      }

      const body = await readJson(request);
      if (typeof body.password !== "string" || !isEqualSecret(body.password, ADMIN_PASSWORD)) {
        attempts.count += 1;
        loginAttempts.set(address, attempts);
        sendJson(response, 401, { error: "Invalid passkey." }, corsHeaders);
        return;
      }

      loginAttempts.delete(address);
      const token = randomBytes(32).toString("base64url");
      removeExpiredSessions.run(Date.now());
      saveSession.run(tokenHash(token), Date.now() + SESSION_DURATION_MS);
      sendJson(response, 200, { authenticated: true }, {
        ...corsHeaders,
        "Set-Cookie": sessionCookie(token, Math.floor(SESSION_DURATION_MS / 1000)),
      });
      return;
    }

    if (request.method === "GET" && path === "/api/auth/session") {
      sendJson(response, 200, { authenticated: Boolean(getSession(request)) }, corsHeaders);
      return;
    }

    if (request.method === "POST" && path === "/api/auth/logout") {
      const hash = getSession(request);
      if (!origin || !allowedOrigins.has(origin)) {
        sendJson(response, 403, { error: "A trusted frontend origin is required." }, corsHeaders);
        return;
      }
      if (hash) deleteSession.run(hash);
      sendJson(response, 200, { authenticated: false }, {
        ...corsHeaders,
        "Set-Cookie": sessionCookie("", 0),
      });
      return;
    }

    if (request.method === "GET" && path === "/api/data") {
      const row = dataQuery.get();
      sendJson(response, 200, {
        data: JSON.parse(row.payload),
        initialized: Boolean(row.initialized),
        version: row.updated_at,
      }, corsHeaders);
      return;
    }

    if (request.method === "POST" && path === "/api/media") {
      if (!requireAdminAndOrigin(request, response, corsHeaders)) return;
      const contentType = (request.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
      const result = saveImage(await readBytes(request, MAX_IMAGE_BYTES), contentType);
      sendJson(response, 201, { url: `/media/${result.filename}` }, corsHeaders);
      return;
    }

    if (request.method === "POST" && path === "/api/media/import-supabase") {
      if (!requireAdminAndOrigin(request, response, corsHeaders)) return;
      const body = await readJson(request);
      let imageUrl;
      try {
        imageUrl = new URL(body.url);
      } catch {
        sendJson(response, 400, { error: "The image URL is invalid." }, corsHeaders);
        return;
      }
      if (
        imageUrl.protocol !== "https:" ||
        imageUrl.username ||
        imageUrl.password ||
        !imageUrl.hostname.endsWith(".supabase.co") ||
        !/^\/storage\/v1\/object\/(?:public|sign)\//.test(imageUrl.pathname)
      ) {
        sendJson(response, 400, { error: "Only public or signed Supabase Storage image URLs can be imported." }, corsHeaders);
        return;
      }

      const remoteResponse = await fetch(imageUrl, {
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      });
      if (!remoteResponse.ok) {
        sendJson(response, 502, { error: "Supabase Storage could not provide this image for migration." }, corsHeaders);
        return;
      }
      const remoteType = (remoteResponse.headers.get("content-type") || "").split(";")[0].toLowerCase();
      const remoteLength = Number(remoteResponse.headers.get("content-length") || 0);
      if (remoteLength > MAX_IMAGE_BYTES) {
        sendJson(response, 413, { error: "Image is too large to migrate." }, corsHeaders);
        return;
      }
      const imageBytes = await readBytes(remoteResponse.body, MAX_IMAGE_BYTES);
      const result = saveImage(imageBytes, remoteType);
      sendJson(response, 201, { url: `/media/${result.filename}` }, corsHeaders);
      return;
    }

    if (request.method === "PUT" && path === "/api/data") {
      if (!requireAdminAndOrigin(request, response, corsHeaders)) return;

      const payload = await readJson(request);
      if (!validateData(payload)) {
        sendJson(response, 400, { error: "Portfolio data is invalid." }, corsHeaders);
        return;
      }

      // Optimistic concurrency: a save based on an older version must not overwrite a newer one.
      const expectedVersion = request.headers["if-match"];
      if (expectedVersion && expectedVersion !== dataQuery.get().updated_at) {
        sendJson(response, 409, { error: "Portfolio data was changed elsewhere. Reload and try again." }, corsHeaders);
        return;
      }

      const version = new Date().toISOString();
      updateData.run(JSON.stringify(payload), version);
      sendJson(response, 200, { ok: true, version }, corsHeaders);
      return;
    }

    sendJson(response, 404, { error: "Not found." }, corsHeaders);
  } catch (error) {
    const status = Number.isInteger(error.status) ? error.status : 500;
    if (status >= 500) console.error("Portfolio API error:", error);
    sendJson(response, status, {
      error: status >= 500 ? "The server could not complete the request." : error.message,
    }, corsHeaders);
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.info(`Portfolio API listening on port ${PORT}`);
});
