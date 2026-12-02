// Shared helpers for the Vercel functions in api/. Files starting with "_" are not routes.
// Mirrors server/index.js (the local SQLite API) but stores everything in a private
// Vercel Blob store, so the live admin can save and the site shows changes immediately.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import process from "node:process";
import { BlobNotFoundError, BlobPreconditionFailedError, get, head, put } from "@vercel/blob";
import {
  DEFAULT_ARTICLES,
  DEFAULT_EDUCATION,
  DEFAULT_EXPERIENCE,
  DEFAULT_EXPLORATIONS,
  DEFAULT_PHOTOS,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
} from "../src/lib/portfolioStorage.js";

export const DATA_PATH = "portfolio/data.json";
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // Vercel caps function request bodies at 4.5 MB.
export const IMAGE_EXTENSIONS = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
  ["image/avif", "avif"],
  ["application/pdf", "pdf"], // résumé uploads
]);

const SESSION_COOKIE = "portfolio_admin_session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Blob operations, kept on one object so they can be swapped out in tests. */
export const storage = {
  async readData() {
    // The version comes from head(), not get(): get() reports the ETag of the (compressed)
    // download, which comes back weak (W/"…") and never matches the ETag put() checks with
    // ifMatch, so every save would be refused as a conflict. Reading the version first means
    // a save racing in between leaves us with an older version, which fails safe (409, retry).
    let meta;
    try {
      meta = await head(DATA_PATH);
    } catch (error) {
      if (error instanceof BlobNotFoundError) return null;
      throw error;
    }
    const result = await get(DATA_PATH, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200) return null;
    const text = await new Response(result.stream).text();
    return { data: JSON.parse(text), version: meta.etag };
  },
  async writeData(data, version) {
    // Pages loaded before the head() fix may still send a weak W/"…" ETag; compare the value.
    const expectedVersion = version?.replace(/^W\//, "");
    try {
      const blob = await put(DATA_PATH, JSON.stringify(data), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        cacheControlMaxAge: 60,
        ...(expectedVersion ? { ifMatch: expectedVersion } : { allowOverwrite: true }),
      });
      return blob.etag;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) {
        throw new HttpError(409, "Portfolio data was changed elsewhere. Reload and try again.");
      }
      throw error;
    }
  },
  async writeImage(pathname, bytes, contentType) {
    await put(pathname, bytes, {
      access: "private",
      contentType,
      addRandomSuffix: false,
      cacheControlMaxAge: 31536000,
    });
  },
  async readImage(pathname) {
    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode !== 200) return null;
    return { stream: result.stream, contentType: result.blob.contentType };
  },
};

export function defaultData() {
  return {
    projects: DEFAULT_PROJECTS,
    articles: DEFAULT_ARTICLES,
    profile: DEFAULT_PROFILE,
    education: DEFAULT_EDUCATION,
    explorations: DEFAULT_EXPLORATIONS,
    experience: DEFAULT_EXPERIENCE,
    photos: DEFAULT_PHOTOS,
  };
}

export function validateData(payload) {
  const collections = ["projects", "articles", "education", "explorations"];
  return payload && typeof payload === "object" &&
    collections.every((key) => Array.isArray(payload[key])) &&
    // Added later, so older data may not have them; when present they must be lists.
    ["experience", "photos"].every((key) => payload[key] === undefined || Array.isArray(payload[key])) &&
    payload.profile && typeof payload.profile === "object" &&
    !Array.isArray(payload.profile);
}

export function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

/** Wraps a handler so thrown HttpErrors become JSON responses and anything else a 500. */
export function handle(fn) {
  return async (request) => {
    try {
      return await fn(request);
    } catch (error) {
      if (error instanceof HttpError) return json(error.status, { error: error.message });
      console.error("Portfolio API error:", error);
      return json(500, { error: "The server could not complete the request." });
    }
  };
}

function adminPassword() {
  const password = process.env.ADMIN_PASSWORD || "";
  if (!password) throw new HttpError(500, "ADMIN_PASSWORD is not set for this deployment.");
  return password;
}

function sessionKey() {
  // Derived from the password, so changing ADMIN_PASSWORD signs everyone out.
  return createHash("sha256")
    .update(`portfolio-admin-session\0${process.env.SESSION_SECRET || adminPassword()}`)
    .digest();
}

function sign(value) {
  return createHmac("sha256", sessionKey()).update(value).digest("base64url");
}

function isEqual(a, b) {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

export function isCorrectPassword(password) {
  return typeof password === "string" && isEqual(password, adminPassword());
}

export function sessionCookie(signedIn) {
  const secure = process.env.VERCEL ? "; Secure" : "";
  if (!signedIn) return `${SESSION_COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  const token = `${expires}.${sign(expires)}`;
  return `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; Max-Age=${SESSION_SECONDS}; SameSite=Lax${secure}`;
}

export function isSignedIn(request) {
  const cookies = request.headers.get("cookie") || "";
  const token = cookies.split(/;\s*/).find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  if (!token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  return isEqual(signature, sign(expires));
}

/** Writes must come from this site's own pages (blocks cross-site form posts). */
export function requireSameOrigin(request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {
    // missing or malformed Origin header
  }
  if (!originHost || originHost !== host) {
    throw new HttpError(403, "A trusted frontend origin is required.");
  }
}

export function requireAdmin(request) {
  requireSameOrigin(request);
  if (!isSignedIn(request)) throw new HttpError(401, "Sign in to update portfolio data.");
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Request body must be valid JSON.");
  }
}
