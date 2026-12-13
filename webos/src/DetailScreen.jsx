/**
 * @file DetailScreen.jsx
 * @brief One title's own page, opened from the browse screen.
 */

import { useEffect } from "react";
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
          {item.content_type === "movie" && (
           <button type="button" className="detail__play" autoFocus>
             Play
           </button>
          )}
          {item.overview && (
            <p className="detail__overview">{item.overview}</p>
          )}
          {cast && <p className="detail__cast">Starring {cast}</p>}
        </div>
      </section>
      {item.content_type === "tv" && (
        <Episodes item={item} token={token} />
      )}
    </main>
  );
}