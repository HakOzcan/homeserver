/**
 * @file BrowseScreen.jsx
 * @brief The library: rows of titles, like the website's library page.
 *        A title's detail page takes the screen while it is open.
 */
import { useEffect, useRef, useState } from "react";
import { ApiError, apiRequest } from "./api.js";
import DetailScreen from "./DetailScreen.jsx";
import Hero from "./Hero.jsx";
import { focusOn } from "./keys.js";
import Poster from "./Poster.jsx";

/**
 * @brief Turns the library answer into one list of rows.
 * @param lib The answer of GET /media/library.
 * @return [{ title, items }], without empty rows.
 */
function toRows(lib) {
  const genres = Object.entries(lib.genre_rows).map(
    ([title, items]) => ({ title, items }),
  );
  const rows = [
    { title: "Continue Watching", items: lib.continue_watching },
    { title: "Recently Added", items: lib.recently_added },
    ...genres,
  ];
  return rows.filter((row) => row.items.length > 0);
}

/**
 * @brief The browse screen.
 * @param token The login token, for the library call.
 * @param user The answer of GET /auth/me.
 * @param onLogout Called when Log out is pressed.
 */
export default function BrowseScreen({ token, user, onLogout }) {
  const [hero, setHero] = useState(null);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const returnTo = useRef(null);

  // Loads the library, and again on each return from a detail page,
  // so Continue Watching shows what was just watched.
  useEffect(() => {
    if (detail) return;
    let stale = false;
    apiRequest("/media/library", { token })
      .then((lib) => {
        if (stale) return;
        setHero(lib.hero);
        setRows(toRows(lib));
      })
      .catch((err) => {
        if (stale) return;
        if (err instanceof ApiError) setError(err.message);
        else setError("Can't reach the server.");
      });
    return () => {
      stale = true;
    };
  }, [token, detail]);

  // Back from a detail page: focus returns to the tile it came from.
useEffect(() => {
  if (detail || !returnTo.current) return;
  focusOn(returnTo.current);
  returnTo.current = null;
}, [detail]);

/** @brief Opens a title's detail page and remembers the tile. */
function openDetail(item) {
  returnTo.current = document.activeElement;
  setDetail(item);
}

  return (
    <>
      <main className="browse" hidden={detail !== null}>
        <header className="browse__top">
          <h1>HakServer</h1>
          <span>{user.username}</span>
          <button type="button" onClick={onLogout}>
            Log out
          </button>
        </header>
        {hero && (
          <Hero
            item={hero}
            token={token}
            onOpen={() => openDetail(hero)}
          />
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {!rows && !error && <p>Loading...</p>}
        {rows?.length === 0 && <p>The library is empty.</p>}
        {rows?.map((row, r) => (
          <section key={row.title} className="row">
            <h2>{row.title}</h2>
            <div className="row__items">
              {row.items.map((item, i) => (
                <button
                  type="button"
                  key={item.id}
                  className="tile"
                  autoFocus={!hero && r === 0 && i === 0}
                  onClick={() => openDetail(item)}
                >
                  <Poster item={item} token={token} />
                  <span>{item.title}</span>
                  <span className="tile__year">{item.release_year}</span>
                  {typeof item.progress_percent === "number" && (
                    <span className="tile__progress">
                      <span style={{ width: `${item.progress_percent}%` }} />
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>
        ))}
      </main>
      {detail && (
        <DetailScreen
          item={detail}
          token={token}
          onBack={() => setDetail(null)}
        />
      )}
    </>
  );
}