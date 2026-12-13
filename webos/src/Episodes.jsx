/**
 * @file Episodes.jsx
 * @brief A show's seasons and episodes, under its detail page's banner.
 */
import {useState} from "react";

/**
 * @brief The season buttons, and the episodes of the season on show.
 * @param seasons The episodes by season number; null while loading.
 * @param error Why they could not be loaded, or "".
 * @param onPlay Called with the episode when OK is pressed on it.
 */
  export default function Episodes({ seasons, error, onPlay }) {
  const [chosen, setChosen] = useState(null);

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
            <button
              type="button"
              className="episode"
              onClick={() => onPlay(ep)}
            >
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