import React, { useEffect, useRef, useState } from "react";

// People who set their system to reduce motion get the poster and a
// Play button, instead of a video that starts by itself.
const REDUCE_MOTION = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

const DESCRIPTION =
    "A silent one-minute tour: approving a new account, logging in, " +
    "browsing the library, streaming a film and switching its quality, " +
    "and playing a game in the browser.";

export default function HomeTour() {
    const video = useRef(null);
    const [playing, setPlaying] = useState(false);

    useEffect(() => {
        // play() fails when the browser blocks autoplay (an iPhone in
        // Low Power Mode, for example); the button then shows Play.
        if (!REDUCE_MOTION) {
            video.current.play().catch(() => {});
        }
    }, []);

    function toggle() {
        if (video.current.paused) {
            video.current.play();
        } else {
            video.current.pause();
        }
    }

    return (
        <figure className="home-top__tour" id="tour">
            <video
                ref={video}
                className="home-top__video"
                width="1920"
                height="1080"
                poster="/tour/poster.webp"
                preload={REDUCE_MOTION ? "none" : "auto"}
                muted
                loop
                playsInline
                aria-label={DESCRIPTION}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
            >
                {/* Phones get the 720p copy: about half the download. */}
                <source
                    src="/tour/tour-720.mp4"
                    type="video/mp4"
                    media="(max-width: 860px)"
                />
                <source src="/tour/tour.mp4" type="video/mp4" />
            </video>

            <figcaption className="home-top__tour-bar">
                <button
                    type="button"
                    className="btn btn--ghost home-top__tour-toggle"
                    onClick={toggle}
                >
                    {playing ? "Pause" : "Play"}
                </button>
                <span>
                    Film excerpts: Big Buck Bunny, &copy; copyright
                    Blender Foundation |{" "}
                    <a href="https://www.bigbuckbunny.org">
                        www.bigbuckbunny.org
                    </a>
                    ,{" "}
                    <a href="https://creativecommons.org/licenses/by/3.0/">
                        CC&nbsp;BY&nbsp;3.0
                    </a>
                </span>
            </figcaption>
        </figure>
    );
}
