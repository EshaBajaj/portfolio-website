const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Could not reach the portfolio API. Check the API server and try again.");
  }

  let body;
  try {
    body = await response.json();
  } catch {
    // A static host (e.g. Vercel) answers /api/* with the site's HTML page.
    throw Object.assign(
      new Error("The portfolio API isn't available right now, so changes can't be saved. Check the deployment's functions and Blob store."),
      { status: response.status, apiMissing: true }
    );
  }

  if (!response.ok) {
    throw Object.assign(
      new Error(body.error || `The portfolio API request failed (${response.status}).`),
      { status: response.status }
    );
  }
  return body;
}

export function getPortfolioData() {
  return request("/data");
}

/** The read-only copy written by `npm run snapshot` into public/portfolio-data.json. */
export async function getPortfolioSnapshot() {
  const response = await fetch(`${import.meta.env.BASE_URL}portfolio-data.json`, { cache: "no-cache" });
  if (!response.ok) throw new Error(`No portfolio snapshot (${response.status}).`);
  return response.json();
}

/**
 * Saves the whole portfolio document. Pass the version it was based on and the
 * server refuses (409) if someone saved a newer version in the meantime.
 */
export function savePortfolioData(data, version) {
  return request("/data", {
    method: "PUT",
    body: JSON.stringify(data),
    headers: version ? { "If-Match": version } : undefined,
  });
}

export function resolveMediaUrl(url) {
  if (url?.startsWith("/media/")) return `${API_BASE_URL}${url}`;
  // Older saved data points at dev-only source paths or the old PNGs; the images now ship
  // as WebP in public/projects/.
  const legacy = url?.match(/^\/(?:src\/assets\/images|projects)\/(\d+)\.png$/);
  return legacy ? `/projects/${legacy[1]}.webp` : url;
}

export async function importSupabaseImage(url) {
  const image = await request("/media/import-supabase", {
    method: "POST",
    body: JSON.stringify({ url }),
  });
  return image.url;
}

export async function uploadPortfolioImage(blob) {
  const image = await request("/media", {
    method: "POST",
    body: blob,
    headers: { "Content-Type": blob.type },
  });
  return image.url;
}

export function loginAdmin(password) {
  return request("/auth/login", { method: "POST", body: JSON.stringify({ password }) });
}

export function getAdminSession() {
  return request("/auth/session");
}

export function logoutAdmin() {
  return request("/auth/logout", { method: "POST", body: "{}" });
}
