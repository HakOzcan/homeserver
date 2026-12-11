/**
 * @file App.jsx
 * @brief The app's root screen; for now, only the login form.
 */
import LoginScreen from "./LoginScreen.jsx";
import { saveToken } from "./auth.js";

export default function App() {
  return <LoginScreen onLogin={saveToken} />;
}