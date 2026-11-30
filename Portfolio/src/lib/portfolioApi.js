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
    throw new Error(`The portfolio API returned an invalid response (${response.status}).`);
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
  return url?.startsWith("/media/") ? `${API_BASE_URL}${url}` : url;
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
