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