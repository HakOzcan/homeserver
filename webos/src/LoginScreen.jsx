/**
 * @file LoginScreen.jsx
 * @brief The email + password form; hands the new token to the app.
 */
import { useState } from "react";
import { ApiError } from "./api.js";
import { login } from "./auth.js";

/**
 * @brief Turns a failed login into one line for the screen.
 * @param err What login() threw.
 * @return The text to show.
 */
function reasonFor(err) {
    if (err instanceof ApiError) {
        // FastAPI answers 422 when the email isn't a valid address.
        if(err.status === 422) return "Check the email address.";
        return err.message;
    }
    return "Can't reach the server.";
}

/**
 * @brief The login screen.
 * @param notice A first message, e.g. why the last session ended.
 * @param onLogin Called with the new token.
 */
export default function LoginScreen({ notice = "", onLogin }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState(notice);
    const [busy, setBusy] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        if (busy) return;
        if (!email || !password) {
            setError("Enter your email and password.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            onLogin(await login(email, password));
        } catch (err) {
            setError(reasonFor(err));
            setBusy(false);
        }
    }

    return (
      <main className="screen screen--photo">
        <form className="card" onSubmit={handleSubmit} noValidate>
          <h1>HakServer</h1>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button type="submit">
            {busy ? "Logging in..." : "Log in"}
          </button>
          <p className="error" role="alert">{error}</p>
        </form>
      </main>
    );
}