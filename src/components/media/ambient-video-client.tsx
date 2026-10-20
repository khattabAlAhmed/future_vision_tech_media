"use client";

import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { useMotionLevel } from "@/components/motion/use-motion-level";
import { FacetLayer } from "@/components/ui/facet-layer";
import { Icon } from "@/components/ui/icon";
import { readChoice } from "@/lib/motion/level";

export interface AmbientVideoText {
  pause: string;
  play: string;
}

/** Runs `task` once the page has loaded and the browser is idle; returns a cancel. */
function whenIdleAfterLoad(task: () => void): () => void {
  let idle: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    if ("requestIdleCallback" in window) idle = requestIdleCallback(task);
    else timer = setTimeout(task, 200);
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    window.removeEventListener("load", schedule);
    if (idle !== undefined) cancelIdleCallback(idle);
    clearTimeout(timer);
  };
}

/** The files to try, in order: the WebM copy first when the browser plays it. */
function clipSources(
  video: HTMLVideoElement,
  mp4: string,
  webm: string | null,
): string[] {
  return webm && video.canPlayType("video/webm") !== "" ? [webm, mp4] : [mp4];
}

/**
 * Stops the download for good: no source left, and `load()` drops the
 * buffer. The reset waits until the frame that removed the clip has painted,
 * so a tap on the motion switch stays quick.
 */
function releaseVideo(video: HTMLVideoElement): void {
  video.pause();
  video.removeAttribute("src");
  requestAnimationFrame(() => setTimeout(() => video.load(), 0));
}

/**
 * The clip, only at the `full` motion level (spec 0007, AC-15, AC-16). The
 * first render matches the server (light, so no video). Leaving `full`
 * unmounts the clip, which stops its download at once.
 */
export function AmbientVideoClient(props: {
  mp4: string;
  webm: string | null;
  text: AmbientVideoText;
}) {
  const { level, choice } = useMotionLevel();
  // The choice as the page opened. A different one now means the visitor
  // used the switch, and an explicit switch to Full starts the clip at once.
  const [openingChoice] = useState(() =>
    typeof document === "undefined" ? null : readChoice(document.cookie),
  );
  if (level !== "full") return null;
  return <FullClip {...props} explicit={choice !== openingChoice} />;
}

function FullClip({
  mp4,
  webm,
  text,
  explicit,
}: {
  mp4: string;
  webm: string | null;
  text: AmbientVideoText;
  explicit: boolean;
}) {
  // Waits for load and idle, unless the visitor just switched to Full.
  const [armed, setArmed] = useState(explicit);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(() => !document.hidden);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (armed) return;
    return whenIdleAfterLoad(() => setArmed(true));
  }, [armed]);

  const mounted = armed && !failed;

  // Stable, so React attaches it once per mounted clip, not on every render.
  const attachVideo = useCallback(
    (video: HTMLVideoElement | null) => {
      videoRef.current = video;
      if (!video) return;
      // The source is set here, not as React children, so the cleanup
      // can clear it and a remount (or a strict mode re-run) sets it again.
      const sources = clipSources(video, mp4, webm);
      let index = 0;
      const onError = () => {
        index += 1;
        const next = sources[index];
        if (next) {
          video.src = next;
          return;
        }
        console.error(
          "[media] The hero clip could not play; the poster stays.",
        );
        setFailed(true);
      };
      video.addEventListener("error", onError);
      video.muted = true;
      video.defaultMuted = true;
      video.src = sources[0] ?? mp4;
      return () => {
        video.removeEventListener("error", onError);
        releaseVideo(video);
        videoRef.current = null;
      };
    },
    [mp4, webm],
  );

  // Pause offscreen or on a hidden tab; resume when both clear.
  useEffect(() => {
    const video = videoRef.current;
    if (!mounted || !video) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView((entry?.intersectionRatio ?? 0) >= 0.25),
      { threshold: 0.25 },
    );
    observer.observe(video);
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [mounted]);

  useEffect(() => {
    const video = videoRef.current;
    if (!mounted || !started || !video) return;
    if (inView && tabVisible && !userPaused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [mounted, started, inView, tabVisible, userPaused]);

  if (!mounted) return null;

  return (
    <div className="absolute inset-0">
      <video
        ref={attachVideo}
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => setStarted(true)}
        className={`absolute inset-0 size-full object-cover transition-opacity duration-(--motion-duration-reveal) ease-(--motion-ease-out) ${started ? "opacity-100" : "opacity-0"}`}
      />
      {started ? (
        <button
          type="button"
          onClick={() => setUserPaused((paused) => !paused)}
          aria-label={userPaused ? text.play : text.pause}
          className="facet facet-sm absolute end-3 bottom-3 isolate flex size-11 cursor-pointer items-center justify-center text-ink [--facet-border:var(--line)] [--facet-fill:var(--surface)] hover:[--facet-border:var(--ink)]"
        >
          <FacetLayer />
          <Icon icon={userPaused ? PlayIcon : PauseIcon} size="md" />
        </button>
      ) : null}
    </div>
  );
}
