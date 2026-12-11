/**
 * @file HomeScreen.jsx
 * @brief A placeholder home screen until the browse step.
 */
/**
 * @brief Says who is logged in, with a way out.
 * @param user The answer of GET /auth/me.
 * @param onLogout Called when Log out is pressed.
 */
export default function HomeScreen({ user, onLogout }) {
  return (
    <main className="screen">
      <div className="card">
        <h1>HakServer</h1>
        <p>Logged in as {user.username}.</p>
        <button type="button" onClick={onLogout} autoFocus>
          Log out
        </button>
      </div>
    </main>
  );
}