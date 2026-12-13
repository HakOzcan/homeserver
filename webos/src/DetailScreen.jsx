/**
 * @file DetailScreen.jsx
 * @brief One title's own page, opened from the browse screen.
 */

import { useEffect, useRef, useState } from "react";
import { ApiError, apiRequest } from "./api.js";
import Episodes from "./Episodes.jsx";
import { facts, genreNames } from "./facts.js";
import { focusOn, isBackKey } from "./keys.js";
import PlayerScreen from "./PlayerScreen.jsx";
import Poster from "./Poster.jsx";

/** @brief How many cast names the page lists. */
const CAST_SHOWN = 5;

/**
 * @brief A show's first episode: the first one of its lowest season.
 * @param seasons The episodes by season number, or null.
 * @return The episode, or null while there is none.
 */
function firstEpisode(seasons) {
  const numbers = Object.keys(seasons || {}).sort((a, b) => a - b);
  return numbers.length > 0 ? seasons[numbers[0]][0] : null;
}

/**
 * @brief The detail page.
 * @param item A library item.
 * @param token The login token, for the backdrop.
 * @param onBack Called when Back (Escape on the PC) is pressed.
 */
export default function DetailScreen({ item, token, onBack }) {
  const [seasons, setSeasons] = useState(null);
  const [seasonsError, setSeasonsError] = useState("");
  const [playing, setPlaying] = useState(null);
  const returnTo = useRef(null);

  // The remote's Back key leaves the page; while a video plays, the
  // player has the key.
  useEffect(() => {
    if (playing) return;
    function handleKey(e) {
      if (!isBackKey(e)) return;
      e.preventDefault();
      onBack();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onBack, playing]);

  // A show's seasons and episodes, loaded by the page so that both the
  // episode list and Play can use them.
  useEffect(() => {
    if (item.content_type !== "tv") return;
    let stale = false;
    apiRequest(`/media/content/${item.id}/episodes`, { token })
      .then((data) => {
        if (!stale) setSeasons(data.seasons);
      })
      .catch((err) => {
        if (stale) return;
        if (err instanceof ApiError) setSeasonsError(err.message);
        else setSeasonsError("Can't reach the server.");
      });
    return () => {
      stale = true;
    };
  }, [item, token]);

  // Back from the player: focus returns to the button that started it.
  useEffect(() => {
    if (playing || !returnTo.current) return;
    focusOn(returnTo.current);
    returnTo.current = null;
  }, [playing]);
  
  /**
   * @brief Starts the video and remembers the button it came from.
   * @param episode For a show, the episode; null for a movie.
   */
  function play(episode) {
    returnTo.current = document.activeElement;
    setPlaying({ episode });
  }
  
  /** @brief Play: the movie, or a show's first episode once loaded. */
  function playTitle() {
    if (item.content_type === "movie") {
      play(null);
    } else {
      const first = firstEpisode(seasons);
      if (first) play(first);
    }
  }

  const genres = genreNames(item);
  const cast = (item.cast || [])
    .slice(0, CAST_SHOWN)
    .map((c) => c.name)
    .join(", ");

  return (
    <>
      <main className="detail" hidden={playing !== null}>
        <section className="detail__top">
          <Poster
            item={item}
            token={token}
            kind="backdrop"
            className="detail__backdrop"
          />
          <div className="detail__text">
            <h1>{item.title}</h1>
            <p className="detail__facts">{facts(item)}</p>
            {genres && <p className="detail__facts">{genres}</p>}
            <button
              type="button"
              className="detail__play"
              onClick={playTitle}
              autoFocus
            >
              Play
            </button>
            {item.overview && (
              <p className="detail__overview">{item.overview}</p>
            )}
            {cast && <p className="detail__cast">Starring {cast}</p>}
          </div>
        </section>
        {item.content_type === "tv" && (
          <Episodes
            seasons={seasons}
            error={seasonsError}
            onPlay={play}
          />
        )}
      </main>
      {playing && (
        <PlayerScreen
          item={item}
          episode={playing.episode}
          onBack={() => setPlaying(null)}
        />
      )}
    </>
  );
}