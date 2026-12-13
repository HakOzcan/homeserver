/**
 * @file Episodes.jsx
 * @brief A show's seasons and episodes, under its detail page's banner.
 */
import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "./api.js";

/**
 * @brief The season buttons, and the episodes of the season on show.
 * @param item The show: a library item.
 * @param token The login token.
 */
export default function Episodes({ item, token }) {
  const [seasons, setSeasons] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let stale = false;
    apiRequest(`/media/content/${item.id}/episodes`, { token })
      .then((data) => {
        if (!stale) setSeasons(data.seasons);
      })
      .catch((err) => {
        if (stale) return;
        if (err instanceof ApiError) setError(err.message);
        else setError("Can't reach the server.");
      });
    return () => {
      stale = true;
    };
  }, [item.id, token]);

  if (error) {
    return <p className="episodes error" role="alert">{error}</p>;
  }
  if (!seasons) return <p className="episodes">Loading episodes...</p>;

  // The season numbers arrive as text ("1", "2"); a - b sorts them
  // as numbers.
  const numbers = Object.keys(seasons).sort((a, b) => a - b);
  if (numbers.length === 0) {
    return <p className="episodes">No episodes yet.</p>;
  }
  // Until a season is picked, the first one is on show.
  const shown = chosen ?? numbers[0];
    return (
    <section className="episodes">
      <div className="episodes__seasons" data-focus-group>
        {numbers.map((n) => (
          <button
            type="button"
            key={n}
            aria-pressed={n === shown}
            onClick={() => setChosen(n)}
          >
            Season {n}
          </button>
        ))}
      </div>
      <ol className="episodes__list">
        {seasons[shown].map((ep) => (
          <li key={ep.episode_number}>
            <button type="button" className="episode">
              <span className="episode__number">{ep.episode_number}</span>
              <span className="episode__title">
                {ep.title || `Episode ${ep.episode_number}`}
              </span>
              {ep.runtime > 0 && (
                <span className="episode__time">{ep.runtime} min</span>
              )}
              {ep.overview && (
                <span className="episode__overview">{ep.overview}</span>
              )}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}