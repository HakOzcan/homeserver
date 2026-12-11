/**
 * @file App.jsx
 * @brief The app's root: the login screen, or the browse screen once
 *        the saved token checks out.
 */
import { useEffect, useState } from "react";
import { ApiError } from "./api.js";
import * as auth from "./auth.js";
import BrowseScreen from "./BrowseScreen.jsx";
import LoginScreen from "./LoginScreen.jsx";
import { handleArrows } from "./keys.js";

/** @brief How often the token swap is checked. */
const CHECK_EVERY_MS = 60 * 1000;

/** @brief Swap the token once this little of it is left. */
const SWAP_WITHIN_MS = 15 * 60 * 1000;

/**
 * @brief True when the server says the token is no good any more.
 * @details Only these answers clear the token. A network error must
 *          not: a Wi-Fi blip is not a logout.
 */
const isDeadToken = (err) =>
  err instanceof ApiError && (err.status === 401 || err.status === 404);

export default function App() {
  const [token, setToken] = useState(auth.loadToken);
  const [user, setUser] = useState(null);
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");
  const [attempt, setAttempt] = useState(0);

  // The remote's arrows, on every screen.
  useEffect(() => {
    window.addEventListener("keydown", handleArrows);
    return () => window.removeEventListener("keydown", handleArrows);
  }, []);

  // Asks the server who the token belongs to.
  useEffect(() => {
    if (!token) return;
    let stale = false;
    auth
      .fetchMe(token)
      .then((me) => {
        if (!stale) setUser(me);
      })
      .catch((err) => {
        if (stale) return;
        if (isDeadToken(err)) {
          auth.clearToken();
          setNotice(
            auth.expiresAt(token) < Date.now()
              ? "Your login ran out. Please log in again."
              : err.message,
          );
          setToken(null);
        } else if (err instanceof ApiError) {
          setProblem(err.message);
        } else {
          setProblem("Can't reach the server.");
        }
      });
    return () => {
      stale = true;
    };
  }, [token, attempt]);

  // Swaps the token in its last 15 minutes, while the app is on
  // screen. The server swaps only a still-valid token, so the check
  // also runs the moment the app comes back into view.
  useEffect(() => {
    if (!token) return;
    let stale = false;
    let busy = false;
  
    async function check() {
      const left = auth.expiresAt(token) - Date.now();
      if (document.hidden || busy || left > SWAP_WITHIN_MS) return;
      busy = true;
      try {
        const fresh = await auth.refresh(token);
        if (stale) return;
        auth.saveToken(fresh);
        setToken(fresh);
      } catch (err) {
        busy = false;
        // A dead token: the who-am-I check above finds out why and
        // logs out. Any other failure: try again next minute.
        if (!stale && isDeadToken(err)) setAttempt((n) => n + 1);
      }
    }
  
    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      stale = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [token]);
  
  function handleLogin(newToken) {
    auth.saveToken(newToken);
    setNotice("");
    setToken(newToken);
  }

  async function handleLogout() {
    try {
      await auth.logout(token);
    } catch {
      // The TV forgets the token anyway.
    }
    auth.clearToken();
    setUser(null);
    setToken(null);
  }

  function retry() {
    setProblem("");
    setAttempt((n) => n + 1);
  }

  if (!token) {
    return <LoginScreen notice={notice} onLogin={handleLogin} />;
  }
  if (problem) {
    return (
      <main className="screen">
        <div className="card">
          <p className="error" role="alert">{problem}</p>
          <button type="button" onClick={retry} autoFocus>
            Try again
          </button>
        </div>
      </main>
    );
  }
  if (!user) {
    return (
      <main className="screen">
        <p>Loading...</p>
      </main>
    );
  }
  return <BrowseScreen token={token} user={user} onLogout={handleLogout} />;
}