/**
 * @file DetailScreen.jsx
 * @brief One title's own page, opened from the browse screen.
 */
import { useEffect } from "react";
import { isBackKey } from "./keys.js";

/**
 * @brief The detail page.
 * @param item A library item.
 * @param onBack Called when Back (Escape on the PC) is pressed.
 */
export default function DetailScreen({ item, onBack }) {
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

  return (
    <main className="detail">
      <section className="detail__top">
        <div className="detail__text">
          <h1>{item.title}</h1>
          {item.content_type === "movie" && (
            <button type="button" autoFocus>
              Play
            </button>
          )}
        </div>
      </section>
    </main>
  );
}