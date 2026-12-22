/**
 * @file PlayerScreen.jsx
 * @brief Full-screen playback of a movie or an episode, with hls.js.
 */
import Hls from "hls.js";
import { useEffect, useRef, useState } from "react";
import { apiRequest, apiUrl } from "./api.js";
import { loadToken } from "./auth.js";
import { focusOn, isBackKey } from "./keys.js";

/** @brief How far Left and Right jump, in seconds. */
const SKIP_SECONDS = 10;

/** @brief How long the strip stays after a key press, in ms. */
const STRIP_MS = 4000;

/** @brief How often the spot is saved while playing, in ms. */
const SAVE_EVERY_MS = 10 * 1000;

/** @brief Whether this device can play Dolby (E-AC-3) audio. */
const DOLBY_OK = MediaSource.isTypeSupported(
  'audio/mp4; codecs="ec-3"',
);

/** @brief Where the last audio track picked is kept. */
const AUDIO_KEY = "audio";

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
 * @brief Whether an audio track is the Dolby one.
 * @details The playlists don't name Dolby's codec, so its folder
 *          name tells: ".../und_dolby/...".
 */
const isDolby = (track) => track.url.includes("dolby");

/**
 * @brief A track's kind: the part of its name in brackets.
 * @return e.g. "Dolby" for "UND (Dolby)" or "English (Dolby)".
 */
const trackName = (track) =>
  track.name.match(/\(([^)]*)\)$/)?.[1] ?? track.name;

/**
 * @brief A quality's label, e.g. "2160p HEVC HDR".
 * @details The larger of its height and its width's 16:9 height,
 *          so 1920x1040 and 1620x1080 are both "1080p".
 */
function levelLabel(level) {
  const wide = Math.round((level.width * 9) / 16);
  const size = Math.max(level.height, wide);
  const codec = level.codecs.includes("hvc1") ? "HEVC" : "H.264";
  const hdr = level.videoRange === "PQ" ? " HDR" : "";
  return `${size}p ${codec}${hdr}`;
}

/**
 * @brief One row of the options panel: its name and choices.
 * @param label The row's name.
 * @param options [{ value, label }].
 * @param value The chosen value.
 * @param onPick Called with the value of the button pressed.
 */
function OptionRow({ label, options, value, onPick }) {
  return (
    <div className="player__row">
      <span>{label}</span>
      <div data-focus-group>
        {options.map((o) => (
          <button
            type="button"
            key={o.value}
            aria-pressed={o.value === value}
            onClick={() => onPick(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * @brief The player.
 * @param item A library item.
 * @param episode For a show, the episode to play; null for a movie.
 * @param onBack Called when Back (Escape on the PC) is pressed.
 */
export default function PlayerScreen({ item, episode, onBack }) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const panelRef = useRef(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);
  const [total, setTotal] = useState(0);
  const [paused, setPaused] = useState(false);
  const [presses, setPresses] = useState(0);
  const [strip, setStrip] = useState(true);
  const [panel, setPanel] = useState(false);
  const [audios, setAudios] = useState([]);
  const [audio, setAudio] = useState(-1);
  const [subtitles, setSubtitles] = useState([]);
  const [subtitle, setSubtitle] = useState(-1);
  const [levels, setLevels] = useState([]);
  const [level, setLevel] = useState(-1);
  const [restart, setRestart] = useState(null);

  // First where to start, then hls.js loads the video piece by piece.
  // Each request reads the token again, so a token swap during a long
  // film changes nothing. A restart (another audio track or quality)
  // begins where the video was, with the quality and subtitle picked.
  useEffect(() => {
    const path = videoPath(item, episode);
    let hls = null;
    let stale = false;
    const where = restart
      ? Promise.resolve(restart.at)
      : startAt(item, episode);
    where.then((start) => {
      if (stale) return;
      hls = new Hls({
        startPosition: start,
        xhrSetup: (xhr) => {
          xhr.setRequestHeader("Authorization", `Bearer ${loadToken()}`);
        },
      });
      hlsRef.current = hls;
      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
        const usable = hls.audioTracks.filter(
          (t) => DOLBY_OK || !isDolby(t),
        );
        // The track picked last time, if this video has one.
        const saved = localStorage.getItem(AUDIO_KEY);
        const again = usable.find((t) => trackName(t) === saved);
        if (again) hls.audioTrack = again.id;
        setAudios(usable);
      });
      hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, (_, data) => {
        setAudio(data.id);
      });
      hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, () => {
        setSubtitles(hls.subtitleTracks);
        if (restart && restart.subtitle >= 0) {
          hls.subtitleTrack = restart.subtitle;
          hls.subtitleDisplay = true;
        }
      });
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLevels(hls.levels);
        if(restart && restart.level >= 0) {
          hls.loadLevel = restart.level;
        }
      });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (!data.fatal) return;
        // A remembered track that fails must not break the
        // next film too.
        localStorage.removeItem(AUDIO_KEY);
        setError(`Can't play this video (${data.details}).`);
      });
      hls.loadSource(apiUrl(`/media/hls/${path}/master.m3u8`));
      hls.attachMedia(videoRef.current);
    });
    return () => {
      stale = true;
      hls?.destroy();
      hlsRef.current = null;
    };
  }, [item, episode, restart]);
  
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
      if (panel) {
        // The panel's buttons have the keys; Back closes it.
        if (isBackKey(e)) {
          e.preventDefault();
          setPanel(false);
        }
        return;
      }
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
      } else if (e.key === "ArrowDown") {
        setPanel(true);
      } else if (e.key !== "ArrowUp") {
        return;
      }
      e.preventDefault();
      setStrip(true);
      setPresses((n) => n + 1);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [item, onBack, panel]);
  
  // The panel opens with focus on the audio track in use.
  useEffect(() => {
    if (!panel) return;
    const pressed = panelRef.current.querySelector(
      "[aria-pressed='true']",
    );
    if (pressed) focusOn(pressed);
  }, [panel]);
  
  /**
   * @brief Switches the audio track; remembers the pick.
   * @details The TV can't switch into Dolby mid-film, but it
   *          can start with it: the player restarts at the
   *          same spot.
   */
  function pickAudio(id) {
    const hls = hlsRef.current;
    if (!hls || id === audio) return;
    const track = hls.audioTracks.find((t) => t.id === id);
    localStorage.setItem(AUDIO_KEY, trackName(track));
    const at = videoRef.current.currentTime;
    setRestart({ at, level, subtitle });
  }

  /** @brief Shows a subtitle track, or none (-1). */
  function pickSubtitle(id) {
    const hls = hlsRef.current;
    if (!hls) return;
    hls.subtitleTrack = id;
    hls.subtitleDisplay = id !== -1;
    setSubtitle(id);
  }
  
  /**
   * @brief Switches the quality; -1 = Auto (hls.js picks).
   * @details The TV freezes when the quality changes mid-film,
   *          but it starts fine at any quality: the player
   *          restarts at the same spot, as for audio.
   */
  function pickLevel(index) {
    if (!hlsRef.current || index === level) return;
    setLevel(index);
    const at = videoRef.current.currentTime;
    setRestart({ at, level: index, subtitle });
  }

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

  const audioOptions = audios.map((t) => ({
    value: t.id,
    label: trackName(t),
  }));

  const subtitleOptions = [
    { value: -1, label: "Off" },
    ...subtitles.map((t) => ({ value: t.id, label: t.name })),
  ];
  const levelOptions = [
    { value: -1, label: "Auto" },
    ...levels
      .map((l, i) => ({ value: i, label: levelLabel(l) }))
      .reverse(),
  ];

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
      {panel && (
          <div className="player__panel" ref={panelRef}>
            <OptionRow
              label="Audio"
              options={audioOptions}
              value={audio}
              onPick={pickAudio}
            />{subtitles.length > 0 && (
              <OptionRow
                label="Subtitles"
                options={subtitleOptions}
                value={subtitle}
                onPick={pickSubtitle}
              />
            )}
            <OptionRow
              label="Quality"
              options={levelOptions}
              value={level}
              onPick={pickLevel}
            />
          </div>
        )}
    </main>
  );
}