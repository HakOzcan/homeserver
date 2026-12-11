/**
 * @file Poster.jsx
 * @brief A title's poster, loaded with the login token.
 */
import { useEffect, useState } from "react";
import { apiImage } from "./api.js";

/**
 * @brief Loaded posters by path, shared by every row.
 * @details One title can sit in several rows, and the token swap
 *          brings a new token; the cache stops both from loading a
 *          poster twice. It holds the promise, so two tiles asking
 *          at once share one download.
 */
const cache = new Map();

/** @brief Where a title's poster lives on the server. */
const posterPath = (item) =>
  `/media/image/${item.content_type}/${item.tmdb_id}/poster.jpg`;

/**
 * @brief Gets a poster from the cache, or starts loading it.
 * @return A promise of its blob: address.
 */
function loadPoster(path, token) {
  if (!cache.has(path)) {
    const loading = apiImage(path, token);
    // A failed load is forgotten, so the next visit tries again.
    loading.catch(() => cache.delete(path));
    cache.set(path, loading);
  }
  return cache.get(path);
}

/**
 * @brief The poster image; nothing until it has loaded.
 * @param item A library item.
 * @param token The login token.
 */
export default function Poster({ item, token }) {
  const path = posterPath(item);
  const [src, setSrc] = useState(null);

  useEffect(() => {
    let stale = false;
    loadPoster(path, token)
      .then((url) => {
        if (!stale) setSrc(url);
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [path, token]);

  if (!src) return null;
  return <img className="tile__poster" src={src} alt="" />;
}