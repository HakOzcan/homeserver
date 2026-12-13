/**
 * @file PlayerScreen.jsx
 * @brief Full-screen playback of a movie or an episode, with hls.js.
 */
import Hls from "hls.js";
import { useEffect, useRef, useState } from "react";
import { apiRequest, apiUrl } from "./api.js";
import { loadToken } from "./auth.js";
import { isBackKey } from "./keys.js";

/** @brief How far Left and Right jump, in seconds. */
const SKIP_SECONDS = 10;

/** @brief How long the strip stays after a key press, in ms. */
const STRIP_MS = 4000;

/** @brief How often the spot is saved while playing, in ms. */
const SAVE_EVERY_MS = 10 * 1000;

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
 * @brief Where playback starts: a movie's saved spot, or the start.
 * @details Only movies resume. The server keeps one spot per title,
 *          so for a show it could belong to another episode.
 * @return Seconds; -1 means the start (the hls.js default).
 */
async function startAt(item, episode) {
  if (episode) return -1;
  try {
    const path = `/media/progress/${item.id}`;
    const saved = await apiRequest(path, { token: loadToken() });
    if (saved.completed || saved.position_seconds <= 0) return -1;
    return saved.position_seconds;
  } catch {
    // No answer: start from the beginning.
    return -1;
  }
}

/**
 * @brief Saves how far the video is, for Continue Watching.
 * @details A failed save is let go: the next one comes soon.
 * @param item The title; for a show, its spot is the show's.
 * @param video The <video> element.
 */
function saveProgress(item, video) {
  if (!(video.duration > 0)) return;
  apiRequest("/media/progress", {
    method: "POST",
    token: loadToken(),
    body: {
      content_id: item.id,
      position_seconds: video.currentTime,
      duration_seconds: video.duration,
    },
  }).catch(() => {});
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

  // First where to start, then hls.js loads the video piece by piece.
  // Each request reads the token again, so a token swap during a long
  // film changes nothing.
  useEffect(() => {
    const path = videoPath(item, episode);
    let hls = null;
    let stale = false;
    startAt(item, episode).then((start) => {
      if (stale) return;
      hls = new Hls({
        startPosition: start,
        xhrSetup: (xhr) => {
          xhr.setRequestHeader("Authorization", `Bearer ${loadToken()}`);
        },
      });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) setError(`Can't play this video (${data.details}).`);
      });
      hls.loadSource(apiUrl(`/media/hls/${path}/master.m3u8`));
      hls.attachMedia(videoRef.current);
    });
    return () => {
      stale = true;
      hls?.destroy();
    };
  }, [item, episode]);
  
  // While playing, the spot is saved every few seconds.
  useEffect(() => {
    const timer = setInterval(() => {
      const video = videoRef.current;
      if (!video.paused) saveProgress(item, video);
    }, SAVE_EVERY_MS);
    return () => clearInterval(timer);
  }, [item]);

  // The remote: OK pauses and plays, Left and Right skip, Back saves
  // the spot and leaves.
  useEffect(() => {
    function handleKey(e) {
      const video = videoRef.current;
      if (isBackKey(e)) {
        saveProgress(item, video);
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
  }, [item, onBack]);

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
        onPause={(e) => {
          setPaused(true);
          saveProgress(item, e.currentTarget);
        }}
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