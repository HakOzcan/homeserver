/**
 * @file api.js
 * @brief Talks to the HakServer API, through the Vite's proxy on the PC, or directly on the TV.
 */

/** @brief "/api" while developing, the full address in a build. */
const API = import.meta.env.DEV
    ? "/api"
    : "https://api.hakserver.cc/api";

/** @brief A failed answer, carrying its status and the reason. */
export class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

/**
 * @brief Sends one request and returns the answer's JSON.
 * @param path The route, e.g. "/auth/me".
 * @param options method (default GET), body (sent as JSON), token.
 * @throws ApiError for a non-2xx answer; TypeError when the server
 *         can't be reached at all.
 */
export async function apiRequest(path, options = {}) {
  const { method = "GET", body, token } = options;
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(API + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // FastAPI puts the reason in "detail" (a list for a 422).
    const reason = typeof data.detail === "string" ? data.detail : "";
    throw new ApiError(res.status, reason || `HTTP ${res.status}`);
  }
  return data;
}

/**
 * @brief Loads an image with the token, for an <img> to show.
 * @details An <img src> can't send the token, so fetch brings the
 *          image in and the browser hands out a local blob: address.
 * @return The blob: address.
 */
export async function apiImage(path, token) {
  const res = await fetch(API + path, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new ApiError(res.status, `HTTP ${res.status}`);
  return URL.createObjectURL(await res.blob());
}

/**
 * @brief The full address of an API path, for code that makes its
 *        own requests (the video player).
 */
export const apiUrl = (path) => API + path;