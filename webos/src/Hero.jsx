/**
 * @file Hero.jsx
 * @brief The banner at the top of the browse screen: the newest title.
 */
import Poster from "./Poster.jsx";

/** @brief The dot between facts (typed as an escape: hard to type). */
const DOT = " \u00b7 ";

/**
 * @brief The rating, year and length, joined by dots.
 * @param item A library item.
 * @return e.g. "★ 7.4 · 2024 · 118 min"; missing facts left out.
 */
function facts(item) {
  const parts = [];
  if (item.rating) parts.push(`\u2605 ${item.rating.toFixed(1)}`);
  if (item.release_year) parts.push(item.release_year);
  if (item.runtime) parts.push(`${item.runtime} min`);
  return parts.join(DOT);
}

/**
 * @brief The banner.
 * @param item The library's hero title.
 * @param token The login token, for the backdrop.
 * @param onOpen Called when More Infor is pressed.
 */
export default function Hero({ item, token, onOpen }) {
  const genres = (item.genres || []).map((g) => g.name).join(DOT);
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