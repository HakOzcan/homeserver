/**
 * @file auth.js
 * @brief The login token: where the app keeps it, and the auth calls.
 */
import { apiRequest } from "./api.js";

/** @brief The localStorage key; the website uses the same name. */
const TOKEN_KEY = "token";

export const loadToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

/**
 * @brief Logs in; the backend ends this account's other session.
 * @return The new access token.
 */
export async function login(email, password) {
  const data = await apiRequest("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  return data.access_token;
}

/** @brief Who the token belongs to: { email, username, ... }. */
export function fetchMe(token) {
  return apiRequest("/auth/me", { token });
}

/** @brief Ends the session on the server too. */
export function logout(token) {
  return apiRequest("/auth/logout", { method: "POST", token });
}

/** @brief Swaps a still-valid token for a fresh one. */
export async function refresh(token) {
  const data = await apiRequest("/auth/refresh", {
    method: "POST",
    token,
  });
  return data.access_token;
}

/**
 * @brief When the token runs out, read from its own "exp" field.
 * @details A token is three base64url parts split by dots; the
 *          middle one is JSON. base64url uses - and _ where atob()
 *          expects + and /.
 * @return Milliseconds since 1970, or 0 if the token can't be read.
 */
export function expiresAt(token) {
  try {
    const part = token.split(".")[1];
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json).exp * 1000;
  } catch {
    return 0;
  }
}