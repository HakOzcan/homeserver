/**
 * @file facts.js
 * @brief A title's facts as one line of text, for the banner and the
 *        detail page.
 */

/** @brief The dot between facts (typed as an escape: hard to type). */
const DOT = " \u00b7 ";

/**
 * @brief The rating, year and length, joined by dots.
 * @param item A library item.
 * @return e.g. "★ 7.4 · 2024 · 118 min"; missing facts left out.
 */
export function facts(item) {
  const parts = [];
  if (item.rating) parts.push(`\u2605 ${item.rating.toFixed(1)}`);
  if (item.release_year) parts.push(item.release_year);
  if (item.runtime) parts.push(`${item.runtime} min`);
  return parts.join(DOT);
}

/**
 * @brief The genres, joined by dots.
 * @param item A library item.
 * @return The genre names with DOT between them; "" if none.
 */
export const genreNames = (item) =>
  (item.genres || []).map((g) => g.name).join(DOT);