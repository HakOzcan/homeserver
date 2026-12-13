/**
 * @file DetailScreen.jsx
 * @brief One title's own page, opened from the browse screen.
 */

import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "./api.js";
import Episodes from "./Episodes.jsx";
import { facts, genreNames } from "./facts.js";
import { isBackKey } from "./keys.js";
import Poster from "./Poster.jsx";

/** @brief How many cast names the page lists. */
const CAST_SHOWN = 5;

/**
 * @brief The detail page.
 * @param item A library item.
 * @param token The login token, for the backdrop.
 * @param onBack Called when Back (Escape on the PC) is pressed.
 */
export default function DetailScreen({ item, token, onBack }) {
    const [seasons, setSeasons] = useState(null);
    const [seasonsError, setSeasonsError] = useState("");

  // The remote's Back key leaves the page.
  useEffect(() => {
    function handleKey(e) {
      if (!isBackKey(e)) return;
      e.preventDefault();
      onBack();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onBack]);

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

  const genres = genreNames(item);
  const cast = (item.cast || [])
    .slice(0, CAST_SHOWN)
    .map((c) => c.name)
    .join(", ");

  return (
    <main className="detail">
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
          <button type="button" className="detail__play" autoFocus>
            Play
          </button>
          {item.overview && (
            <p className="detail__overview">{item.overview}</p>
          )}
          {cast && <p className="detail__cast">Starring {cast}</p>}
        </div>
      </section>
      {item.content_type === "tv" && (
        <Episodes seasons={seasons} error={seasonsError} />
      )}
    </main>
  );
}