/**
 * @file Poster.jsx
 * @brief A title's poster or backdrop, loaded with the login token.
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

/** @brief Where a title's image lives; kind = poster or backdrop. */
const imagePath = (item, kind) =>
  `/media/image/${item.content_type}/${item.tmdb_id}/${kind}.jpg`;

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
 * @brief The image; nothing until it has loaded.
 * @param item A library item.
 * @param token The login token.
 * @param kind "poster" (the default) or "backdrop".
 * @param className The <img>'s class.
 */
export default function Poster({
  item,
  token,
  kind = "poster",
  className = "tile__poster",
}) {
  const path = imagePath(item, kind);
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
  return <img className={className} src={src} alt="" />;
}