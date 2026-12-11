/**
 * @file keys.js
 * @brief The remote's arrow keys: Up and Down move focus between the
 *        screen's fields and buttons.
 */

/** @brief What the remote can land on. */
const FOCUSABLE = "input, button, a[href]";

/**
 * @brief Moves focus one step up or down the screen.
 * @param step -1 for up, +1 for down.
 */
function moveFocus(step) {
  const items = [...document.querySelectorAll(FOCUSABLE)];
  const i = items.indexOf(document.activeElement);
  // Nothing focused yet: any arrow starts at the top.
  const next = i === -1 ? items[0] : items[i + step];
  if (next) next.focus();
}

/**
 * @brief The keydown handler; App listens with it on the window.
 * @param e The keyboard event.
 */
export function handleArrows(e) {
  if (e.key === "ArrowDown") moveFocus(1);
  else if (e.key === "ArrowUp") moveFocus(-1);
  else return;
  e.preventDefault();
}