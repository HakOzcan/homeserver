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

/** @brief How long the strip stays after a key press, in ms. */
const STRIP_MS = 4000;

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
 * @brief Seconds as a clock: "1:02:03", or "2:03" under an hour.
 * @param seconds A time in seconds; NaN while the length is unknown.
 */
function clock(seconds) {
  const all = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  const h = Math.floor(all / 3600);
  const m = Math.floor((all % 3600) / 60);
  const s = String(all % 60).padStart(2, "0");
  if (h === 0) return `${m}:${s}`;
  return `${h}:${String(m).padStart(2, "0")}:${s}`;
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
  const [now, setNow] = useState(0);
  const [total, setTotal] = useState(0);
  const [paused, setPaused] = useState(false);
  const [presses, setPresses] = useState(0);
  const [strip, setStrip] = useState(true);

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
      } else if (e.key !== "ArrowUp" && e.key !== "ArrowDown") {
        return;
      }
      e.preventDefault();
      setStrip(true);
      setPresses((n) => n + 1);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onBack]);

  // The strip hides a moment after the start or the last key press:
  // each press starts the timer again. While paused, the strip stays.
  useEffect(() => {
    const timer = setTimeout(() => setStrip(false), STRIP_MS);
    return () => clearTimeout(timer);
  }, [presses]);  
  const heading = episode
    ? `${item.title}: S${episode.season_number} E${episode.episode_number}`
    : item.title;
  const percent = total > 0 ? (now / total) * 100 : 0;

  return (
    <main className="player">
      <video
        ref={videoRef}
        className="player__video"
        autoPlay
        onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
        onDurationChange={(e) => setTotal(e.currentTarget.duration)}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onEnded={onBack}
      />
      {error && <p className="player__error" role="alert">{error}</p>}
      <div className="player__strip" hidden={!strip && !paused}>
        <h1>{heading}</h1>
        <div className="player__bar">
          <span style={{ width: `${percent}%` }} />
        </div>
        <p className="player__time">
          <span>
            {clock(now)} / {clock(total)}
          </span>
          {paused && <span>Paused</span>}
        </p>
      </div>
    </main>
  );
}