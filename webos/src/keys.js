/**
 * @file keys.js
 * @brief The remote's arrow keys: focus moves to the nearest field or
 *        button in the arrow's direction.
 */

/** @brief What the remote can land on. */
const FOCUSABLE = "input, button, a[href]";

/** @brief The arrow keys and the way each one points. */
const DIRECTIONS = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

/**
 * @brief Measures how far b lies from a in one direction.
 * @param a The focused element's box.
 * @param b A candidate's box.
 * @param dir "left", "right", "up" or "down".
 * @return { along, across }: the gap in the arrow's direction, and how
 *         far off to the side; null when b is not that way.
 */
function measure(a, b, dir) {
  const gaps = {
    left: a.left - b.right,
    right: b.left - a.right,
    up: a.top - b.bottom,
    down: b.top - a.bottom,
  };
  const along = gaps[dir];
  if (along < 0) return null;
  if (dir === "left" || dir === "right") {
    // Sideways moves stay in the same row.
    if (b.bottom <= a.top || b.top >= a.bottom) return null;
    return { along, across: Math.abs(b.top - a.top) };
  }
  const middle = (box) => box.left + box.width / 2;
  return { along, across: Math.abs(middle(b) - middle(a)) };
}

/**
 * @brief Moves focus to the nearest element in one direction.
 * @details Nearest = the smallest gap; among equal gaps (a whole row),
 *          the one most in line with the focused element.
 * @param dir "left", "right", "up" or "down".
 */
function moveFocus(dir) {
  const items = [...document.querySelectorAll(FOCUSABLE)];
  const from = document.activeElement;
  // Nothing focused yet: any arrow starts at the top.
  if (!items.includes(from)) {
    items[0]?.focus();
    return;
  }
  const a = from.getBoundingClientRect();
  let best = null;
  let bestGap = null;
  for (const el of items) {
    if (el === from) continue;
    const gap = measure(a, el.getBoundingClientRect(), dir);
    if (!gap) continue;
    const closer =
      !bestGap ||
      gap.along < bestGap.along ||
      (gap.along === bestGap.along && gap.across < bestGap.across);
    if (closer) {
      best = el;
      bestGap = gap;
    }
  }
  if (!best) return;
  // Keep the focused row in the middle of the screen.
  best.focus({ preventScroll: true });
  best.scrollIntoView({ block: "center", inline: "nearest" });
}

/**
 * @brief The keydown handler; App listens with it on the window.
 * @param e The keyboard event.
 */
export function handleArrows(e) {
  const dir = DIRECTIONS[e.key];
  if (!dir) return;
  // Left and Right inside a text field move the text cursor.
  const typing = e.target.tagName === "INPUT";
  if (typing && (dir === "left" || dir === "right")) return;
  e.preventDefault();
  moveFocus(dir);
}