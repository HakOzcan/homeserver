/**
 * @file PlayerScreen.jsx
 * @brief Full-screen playback of a movie or an episode, with hls.js.
 */
import Hls from "hls.js";
import { useEffect, useRef, useState } from "react";
import { apiUrl } from "./api.js";
import { loadToken } from "./auth.js";
import { isBackKey } from "./keys.js";

/** @brief How far Left and Right jump, in seconds. */
const SKIP_SECONDS = 10;

/**
 * @brief Where a title's video lives, under /media/hls.
 * @param item A library item.
 * @param episode For a show, the episode; null for a movie.
 * @return e.g. "movies/603" or "tv/1396/01/05".
 */
function videoPath(item, episode) {
  if (!episode) return `movies/${item.tmdb_id}`;
  const two = (n) => String(n).padStart(2, "0");
  const season = two(episode.season_number);
  const number = two(episode.episode_number);
  return `tv/${item.tmdb_id}/${season}/${number}`;
}

/**
 * @brief The player.
 * @param item A library item.
 * @param episode For a show, the episode to play; null for a movie.
 * @param onBack Called when Back (Escape on the PC) is pressed.
 */
export default function PlayerScreen({ item, episode, onBack }) {
  const videoRef = useRef(null);
  const [error, setError] = useState("");

  // hls.js loads the video piece by piece. Each request reads the
  // token again, so a token swap during a long film changes nothing.
  useEffect(() => {
    const path = videoPath(item, episode);
    const hls = new Hls({
      xhrSetup: (xhr) => {
        xhr.setRequestHeader("Authorization", `Bearer ${loadToken()}`);
      },
    });
    hls.on(Hls.Events.ERROR, (_, data) => {
      if (data.fatal) setError(`Can't play this video (${data.details}).`);
    });
    hls.loadSource(apiUrl(`/media/hls/${path}/master.m3u8`));
    hls.attachMedia(videoRef.current);
    return () => hls.destroy();
  }, [item, episode]);

    // The remote: OK pauses and plays, Left and Right skip, Back leaves.
  useEffect(() => {
    function handleKey(e) {
      const video = videoRef.current;
      if (isBackKey(e)) {
        onBack();
      } else if (e.key === "Enter") {
        // A held button repeats its key; only the first press counts.
        if (e.repeat) return;
        if (video.paused) video.play();
        else video.pause();
      } else if (e.key === "ArrowLeft") {
        video.currentTime -= SKIP_SECONDS;
      } else if (e.key === "ArrowRight") {
        video.currentTime += SKIP_SECONDS;
      } else {
        return;
      }
      e.preventDefault();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onBack]);

  return (
    <main className="player">
      <video
        ref={videoRef}
        className="player__video"
        autoPlay
        onEnded={onBack}
      />
      {error && <p className="player__error" role="alert">{error}</p>}
    </main>
  );
}