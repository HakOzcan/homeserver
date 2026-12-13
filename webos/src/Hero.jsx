/**
 * @file Hero.jsx
 * @brief The banner at the top of the browse screen: the newest title.
 */

import { facts, genreNames } from "./facts.js";
import Poster from "./Poster.jsx";

/**
 * @brief The banner.
 * @param item The library's hero title.
 * @param token The login token, for the backdrop.
 * @param onOpen Called when More Info is pressed.
 */
export default function Hero({ item, token, onOpen }) {
  const genres = genreNames(item);
  return (
    <section className="hero">
      <Poster
        item={item}
        token={token}
        kind="backdrop"
        className="hero__backdrop"
      />
      <div className="hero__text">
        <h2>{item.title}</h2>
        <p className="hero__facts">{facts(item)}</p>
        {genres && <p className="hero__facts">{genres}</p>}
        <p className="hero__overview">{item.overview}</p>
        <button type="button" onClick={onOpen} autoFocus>
          More Info
        </button>
      </div>
    </section>
  );
}