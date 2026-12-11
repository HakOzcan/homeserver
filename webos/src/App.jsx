/**
 * @file App.jsx
 * @brief The app's root: the login screen, or the home screen once
 *        the saved token checks out.
 */
import { useEffect, useState } from "react";
import { ApiError } from "./api.js";
import * as auth from "./auth.js";
import HomeScreen from "./HomeScreen.jsx";
import LoginScreen from "./LoginScreen.jsx";
import { handleArrows } from "./keys.js";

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
          setNotice(err.message);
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
  return <HomeScreen user={user} onLogout={handleLogout} />;
}