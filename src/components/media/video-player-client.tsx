"use client";

import {
  ClosedCaptioningIcon,
  CornersInIcon,
  CornersOutIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
} from "@phosphor-icons/react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Slider, SliderThumb, SliderTrack } from "react-aria-components";

import { Glyph } from "@/components/brand/glyph";
import { MediaDialog } from "@/components/ui/dialog";
import { FacetLayer } from "@/components/ui/facet-layer";
import { Icon } from "@/components/ui/icon";
import { MediaFrame } from "@/components/ui/media-frame";
import { cn } from "@/lib/cn";
import type { Direction, Locale } from "@/lib/i18n/editions";
import type { MediaRatio } from "@/lib/media/ratio";
import { formatTime } from "@/lib/media/time";
import { youTubeWatchUrl } from "@/lib/media/youtube";
import {
  isIos,
  loadYouTubeApi,
  YouTubeState,
  type YouTubePlayer,
} from "@/lib/media/youtube-api";

/** The player text, plain strings only, so the server facade can pass it. */
export interface VideoText {
  /** "Play video: <title>". */
  play: string;
  pause: string;
  loading: string;
  /** Holds `{elapsed}` and `{total}`, filled in with the formatted times. */
  position: string;
  mute: string;
  unmute: string;
  volume: string;
  seek: string;
  captionsOn: string;
  captionsOff: string;
  fullscreen: string;
  exitFullscreen: string;
  close: string;
  /** "Length 2:45", or null when the video has no duration. */
  duration: string | null;
  unavailable: string;
  watchOnYouTube: string;
}

type Status =
  "idle" | "loading" | "ready" | "playing" | "paused" | "ended" | "failed";

type Captions = "off" | "on" | "hidden";

/** Read once, on the first press (never during render or hydration). */
interface Device {
  coarse: boolean;
  fullscreenEnabled: boolean;
  ios: boolean;
}

// Spec 0007: one 10 s budget from the press to onReady (AC-13), the
// autoplay check (AC-11), the captions check (AC-9) and the time poll.
const readyBudgetMs = 10_000;
const autoplayCheckMs = 1_500;
const captionsCheckMs = 3_000;
const pollMs = 250;
// A stall shorter than this shows no loader, so a seek never flashes it.
const bufferingMs = 400;
const seekStep = 5;

/** Fired on `window` when a player starts; every other player pauses (AC-12). */
export const videoPlayEvent = "fv:video-play";

const controlClass =
  "flex size-11 shrink-0 cursor-pointer items-center justify-center text-ink transition-colors duration-150 hover:bg-surface aria-pressed:bg-surface aria-pressed:text-highlight";

interface Track {
  languageCode: string;
}

// YouTube's captions values are undocumented, so only a non empty
// `languageCode` counts as a track (AC-9).
function isTrack(value: unknown): value is Track {
  if (typeof value !== "object" || value === null) return false;
  const code = (value as { languageCode?: unknown }).languageCode;
  return typeof code === "string" && code !== "";
}

const primaryTag = (code: string) => code.toLowerCase().split("-")[0];

/** The page language track: exact first, then the primary subtag. */
function pageTrack(tracks: Track[], locale: Locale): Track | undefined {
  return (
    tracks.find((track) => track.languageCode.toLowerCase() === locale) ??
    tracks.find((track) => primaryTag(track.languageCode) === locale)
  );
}

/** Focus on a control keeps its own Space and arrow keys (AC-10). */
function isOnControl(target: EventTarget): boolean {
  return (
    target instanceof Element &&
    target.closest('button, a, input, [role="slider"]') !== null
  );
}

export interface VideoPlayerClientProps {
  id: string;
  title: string;
  duration: string | null;
  mode: "inline" | "dialog";
  ratio: MediaRatio;
  locale: Locale;
  dir: Direction;
  facet: boolean;
  className?: string;
  text: VideoText;
  /** The server rendered poster image. */
  poster: ReactNode;
  /** The server rendered loader, shown while the video loads or buffers. */
  loader: ReactNode;
  /** The `<noscript>` YouTube link, server rendered. */
  noscript: ReactNode;
}

export function VideoPlayerClient({
  id,
  title,
  duration,
  mode,
  ratio,
  locale,
  dir,
  facet,
  className,
  text,
  poster,
  loader,
  noscript,
}: VideoPlayerClientProps) {
  const instanceId = useId();
  const [status, setStatus] = useState<Status>("idle");
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<Device | null>(null);
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(0);
  const [scrub, setScrub] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [captions, setCaptions] = useState<Captions>("hidden");
  const [captionsFailed, setCaptionsFailed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [mount, setMount] = useState<HTMLDivElement | null>(null);

  const playerRef = useRef<YouTubePlayer | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const playPauseRef = useRef<HTMLButtonElement | null>(null);
  const failLinkRef = useRef<HTMLAnchorElement | null>(null);
  const seekInputRef = useRef<HTMLInputElement | null>(null);
  const timers = useRef({
    budget: undefined as ReturnType<typeof setTimeout> | undefined,
    autoplay: undefined as ReturnType<typeof setTimeout> | undefined,
    captions: undefined as ReturnType<typeof setTimeout> | undefined,
    buffering: undefined as ReturnType<typeof setTimeout> | undefined,
    poll: undefined as ReturnType<typeof setInterval> | undefined,
  });
  // Captions sync state for the current player (AC-9), reset on destroy.
  const captionsSync = useRef({
    ready: false,
    shown: false,
    switched: false,
    pending: false,
    failed: false,
  });
  const focusOnPlay = useRef(false);

  const stopPoll = useCallback(() => {
    clearInterval(timers.current.poll);
    timers.current.poll = undefined;
  }, []);

  const clearTimers = useCallback(() => {
    const all = timers.current;
    clearTimeout(all.budget);
    clearTimeout(all.autoplay);
    clearTimeout(all.captions);
    clearTimeout(all.buffering);
    stopPoll();
  }, [stopPoll]);

  const destroyPlayer = useCallback(() => {
    clearTimers();
    captionsSync.current = {
      ready: false,
      shown: false,
      switched: false,
      pending: false,
      failed: false,
    };
    setCaptions("hidden");
    setCaptionsFailed(false);
    setBuffering(false);
    const player = playerRef.current;
    playerRef.current = null;
    try {
      player?.destroy();
    } catch (error) {
      console.error("[media] The video player could not be destroyed:", error);
    }
  }, [clearTimers]);

  const fail = useCallback(
    (reason: unknown) => {
      console.error("[media] The video could not play:", reason);
      destroyPlayer();
      setOpen(false);
      setAnnounce("");
      setStatus("failed");
    },
    [destroyPlayer],
  );

  const startPoll = useCallback(() => {
    stopPoll();
    timers.current.poll = setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      setCurrent(player.getCurrentTime());
      setTotal(player.getDuration());
    }, pollMs);
  }, [stopPoll]);

  const failCaptions = useCallback((reason: unknown) => {
    const sync = captionsSync.current;
    sync.pending = false;
    sync.failed = true;
    clearTimeout(timers.current.captions);
    console.error("[media] Captions are not available here:", reason);
    setCaptions("hidden");
    setCaptionsFailed(true);
  }, []);

  // One idempotent sync with YouTube's captions module, run on every
  // onApiChange report, on onReady, on state changes and after a press
  // (AC-9). The button shows only once YouTube reports the module with a
  // non empty tracklist; after that it only follows the shown track.
  const syncCaptions = useCallback(() => {
    const sync = captionsSync.current;
    const player = playerRef.current;
    if (!player || !sync.ready || sync.failed) return;
    try {
      const options: unknown = player.getOptions();
      if (!Array.isArray(options) || !options.includes("captions")) return;
      const list = player.getOption("captions", "tracklist");
      const tracks = Array.isArray(list) ? list.filter(isTrack) : [];
      if (tracks.length === 0 && !sync.shown) return;
      const shownTrack = player.getOption("captions", "track");
      const matched = pageTrack(tracks, locale);

      if (sync.pending) {
        const pick = matched ?? tracks[0];
        if (!pick) return;
        player.setOption("captions", "track", {
          languageCode: pick.languageCode,
        });
        sync.pending = false;
        clearTimeout(timers.current.captions);
        setCaptions("on");
        return;
      }

      const on = isTrack(shownTrack);
      if (!sync.shown && !sync.switched) {
        // YouTube may already show a track in another language; switch it
        // to the page language once, when the button first shows.
        if (on && matched && pageTrack([shownTrack], locale) === undefined) {
          player.setOption("captions", "track", {
            languageCode: matched.languageCode,
          });
        }
        sync.switched = true;
      }
      sync.shown = true;
      setCaptions(on ? "on" : "off");
    } catch (error) {
      // Before the button ever showed, a throw means "not yet".
      if (sync.shown) failCaptions(error);
    }
  }, [failCaptions, locale]);

  // Create the player once its box exists (inline frame or dialog stage).
  useEffect(() => {
    if (status !== "loading" || !mount || playerRef.current) return;
    let cancelled = false;
    loadYouTubeApi()
      .then((api) => {
        if (cancelled) return;
        // YouTube replaces its target with an iframe, so it gets a child
        // React does not own.
        const target = document.createElement("div");
        mount.replaceChildren(target);
        const player = new api.Player(target, {
          videoId: id,
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          playerVars: {
            controls: 0,
            disablekb: 1,
            playsinline: 1,
            rel: 0,
            iv_load_policy: 3,
            fs: device?.ios ? 1 : 0,
            hl: locale,
            cc_lang_pref: locale,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              clearTimeout(timers.current.budget);
              const iframe = player.getIframe();
              iframe.tabIndex = -1;
              iframe.title = title;
              setTotal(player.getDuration());
              setMuted(player.isMuted());
              setVolume(player.getVolume());
              // Reports before onReady are ignored, so sync once here in
              // case the captions report came first (AC-9).
              captionsSync.current.ready = true;
              syncCaptions();
              player.playVideo();
              timers.current.autoplay = setTimeout(() => {
                if (player.getPlayerState() !== YouTubeState.playing) {
                  setAnnounce("");
                  setStatus((now) => (now === "loading" ? "ready" : now));
                }
              }, autoplayCheckMs);
            },
            onStateChange: ({ data }) => {
              syncCaptions();
              clearTimeout(timers.current.buffering);
              if (data === YouTubeState.buffering) {
                timers.current.buffering = setTimeout(
                  () => setBuffering(true),
                  bufferingMs,
                );
              } else {
                setBuffering(false);
              }
              if (data === YouTubeState.playing) {
                clearTimeout(timers.current.autoplay);
                setAnnounce("");
                setStatus("playing");
                window.dispatchEvent(
                  new CustomEvent(videoPlayEvent, {
                    detail: { id: instanceId },
                  }),
                );
                startPoll();
              } else if (data === YouTubeState.paused) {
                stopPoll();
                setCurrent(player.getCurrentTime());
                setStatus("paused");
              } else if (data === YouTubeState.ended) {
                stopPoll();
                setCurrent(player.getDuration());
                setStatus("ended");
              }
            },
            onError: ({ data }) => fail(`YouTube error ${data}`),
            onApiChange: syncCaptions,
          },
        });
        playerRef.current = player;
      })
      .catch((error: unknown) => {
        if (!cancelled) fail(error);
      });
    return () => {
      cancelled = true;
    };
  }, [
    status,
    mount,
    id,
    title,
    locale,
    device,
    instanceId,
    fail,
    startPoll,
    stopPoll,
    syncCaptions,
  ]);

  // Focus moves to the play and pause control once playback starts (AC-8).
  useEffect(() => {
    if (status === "playing" && focusOnPlay.current) {
      focusOnPlay.current = false;
      playPauseRef.current?.focus();
    }
    if (status === "failed") failLinkRef.current?.focus();
  }, [status]);

  // Only one player plays at a time (AC-12).
  useEffect(() => {
    const onOtherPlay = (event: Event) => {
      const detail: unknown = (event as CustomEvent).detail;
      const other = (detail as { id?: unknown } | null)?.id;
      const player = playerRef.current;
      if (
        other !== instanceId &&
        player?.getPlayerState() === YouTubeState.playing
      ) {
        player.pauseVideo();
      }
    };
    const onFullscreen = () =>
      setFullscreen(
        document.fullscreenElement !== null &&
          document.fullscreenElement === stageRef.current,
      );
    window.addEventListener(videoPlayEvent, onOtherPlay);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      window.removeEventListener(videoPlayEvent, onOtherPlay);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, [instanceId]);

  // A route change or the dialog closing destroys the player (AC-12).
  useEffect(() => destroyPlayer, [destroyPlayer]);

  // React Aria speaks the slider value as a number; the spec wants the
  // position in words (AC-8), set after each render.
  const seekValue = scrub ?? Math.min(current, total);
  const positionText = text.position
    .replace("{elapsed}", formatTime(seekValue))
    .replace("{total}", formatTime(total));
  useLayoutEffect(() => {
    seekInputRef.current?.setAttribute("aria-valuetext", positionText);
  });

  const start = () => {
    if (status === "loading" || status === "failed") return;
    const player = playerRef.current;
    if (player) {
      if (status === "ended") player.seekTo(0, true);
      player.playVideo();
      return;
    }
    focusOnPlay.current = true;
    setDevice({
      coarse: matchMedia("(pointer: coarse)").matches,
      fullscreenEnabled: document.fullscreenEnabled,
      ios: isIos(),
    });
    setCurrent(0);
    setAnnounce(text.loading);
    setStatus("loading");
    timers.current.budget = setTimeout(
      () => fail(`No onReady within ${readyBudgetMs / 1000} s`),
      readyBudgetMs,
    );
    if (mode === "dialog") setOpen(true);
  };

  const togglePlay = () => {
    const player = playerRef.current;
    if (status === "playing" && player) player.pauseVideo();
    else start();
  };

  const seekTo = (seconds: number) => {
    const player = playerRef.current;
    if (!player || total <= 0) return;
    const next = Math.min(Math.max(seconds, 0), total);
    player.seekTo(next, true);
    setCurrent(next);
  };

  const toggleMute = () => {
    const player = playerRef.current;
    if (!player) return;
    if (player.isMuted()) player.unMute();
    else player.mute();
    setMuted(!muted);
  };

  const changeVolume = (value: number) => {
    const player = playerRef.current;
    if (!player) return;
    player.setVolume(value);
    if (value > 0 && player.isMuted()) {
      player.unMute();
      setMuted(false);
    }
    setVolume(value);
  };

  const toggleFullscreen = () => {
    const stage = stageRef.current;
    if (!stage || !device?.fullscreenEnabled) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stage.requestFullscreen();
  };

  const toggleCaptions = () => {
    const player = playerRef.current;
    const sync = captionsSync.current;
    if (!player || sync.pending) return;
    try {
      if (captions === "on") {
        player.unloadModule("captions");
        setCaptions("off");
        return;
      }
      sync.pending = true;
      player.loadModule("captions");
    } catch (error) {
      failCaptions(error);
      return;
    }
    // The module usually stays loaded, so the sync right after the press
    // answers it; the 3 s check runs only when it does not (AC-9).
    syncCaptions();
    if (!sync.pending) return;
    clearTimeout(timers.current.captions);
    timers.current.captions = setTimeout(() => {
      if (captionsSync.current.pending) {
        failCaptions(
          new Error(`No captions module within ${captionsCheckMs / 1000} s`),
        );
      }
    }, captionsCheckMs);
  };

  // Shortcuts work only while focus is inside the player (AC-10).
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    const forward = dir === "rtl" ? "arrowleft" : "arrowright";
    const back = dir === "rtl" ? "arrowright" : "arrowleft";
    const free = !isOnControl(event.target);
    if (key === "k" || (free && key === " ")) {
      event.preventDefault();
      togglePlay();
    } else if (key === "m" && playerRef.current) {
      event.preventDefault();
      toggleMute();
    } else if (key === "f" && playerRef.current) {
      event.preventDefault();
      toggleFullscreen();
    } else if (free && (key === forward || key === back) && playerRef.current) {
      event.preventDefault();
      seekTo(current + (key === forward ? seekStep : -seekStep));
    }
  };

  // The slider thumb's own arrows seek 5 s, mirrored in RTL (AC-8).
  const onSeekKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = event.key;
    const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const back = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    const step =
      key === forward || key === "ArrowUp"
        ? seekStep
        : key === back || key === "ArrowDown"
          ? -seekStep
          : 0;
    if (step === 0) return;
    event.preventDefault();
    event.stopPropagation();
    seekTo(current + step);
  };

  const closeDialog = (isOpen: boolean) => {
    if (isOpen) return;
    destroyPlayer();
    setOpen(false);
    setFullscreen(false);
    setAnnounce("");
    setStatus("idle");
  };

  const hasPlayer =
    status === "ready" ||
    status === "playing" ||
    status === "paused" ||
    status === "ended";
  const busy = status === "loading";

  const playButton = (active: boolean) => (
    <button
      type="button"
      onClick={start}
      aria-label={text.play}
      aria-disabled={active && busy ? true : undefined}
      aria-busy={active && busy ? true : undefined}
      className={cn(
        "group absolute inset-0 flex cursor-pointer items-center justify-center focus-visible:-outline-offset-4",
        active && busy && "cursor-progress",
      )}
    >
      {active && busy ? null : (
        <span className="facet facet-sm relative isolate flex size-16 items-center justify-center text-on-accent [--facet-border:var(--accent-edge)] [--facet-fill:var(--accent)] group-hover:text-surface group-hover:[--facet-border:var(--ink)] group-hover:[--facet-fill:var(--ink)]">
          <FacetLayer />
          <Glyph name="play" size="md" />
        </span>
      )}
    </button>
  );

  // Shown while the first frame loads and when playback stalls (spec 0020.4,
  // AC-Y4). The live region already says it, so this is for the eyes only;
  // at still the mark does not move, so the words show beside it.
  const waiting = (
    <div
      aria-hidden="true"
      data-video-waiting=""
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
    >
      <div className="facet facet-sm relative isolate flex min-w-20 flex-col items-center gap-2 p-4 text-ink [--facet-border:var(--line)] [--facet-fill:var(--surface)]">
        <FacetLayer />
        {loader}
        <span className="hidden text-caption motion-still:block">
          {text.loading}
        </span>
      </div>
    </div>
  );

  // The video box. `active` is where the player lives: the inline frame,
  // or the dialog stage; the page facade in dialog mode is never active.
  const stage = (active: boolean) => (
    <MediaFrame ratio={ratio} facet={facet}>
      {poster}
      {active && status !== "idle" && status !== "failed" ? (
        <div
          ref={setMount}
          className="absolute inset-0 [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:size-full"
        />
      ) : null}
      {active &&
      (status === "playing" || status === "paused" || status === "ended") ? (
        // Pointer only: the play and pause control is the keyboard path.
        <div
          aria-hidden="true"
          onClick={togglePlay}
          className="absolute inset-0 cursor-pointer"
        />
      ) : null}
      {status !== "failed" &&
      (!active ||
        status === "idle" ||
        status === "loading" ||
        status === "ready")
        ? playButton(active)
        : null}
      {active && (busy || buffering) ? waiting : null}
    </MediaFrame>
  );

  const titleRow = (
    <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-1">
      <p className="min-w-0 font-semibold text-ink">{title}</p>
      {duration && text.duration ? (
        <p className="text-small text-ink-muted">
          <span className="sr-only">{text.duration}</span>
          <bdi dir="ltr" aria-hidden="true" className="tabular-nums">
            {duration}
          </bdi>
        </p>
      ) : null}
      {noscript}
    </div>
  );

  const failure = (
    <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-1">
      <p className="text-small text-ink-muted">{text.unavailable}</p>
      <a
        ref={failLinkRef}
        href={youTubeWatchUrl(id)}
        className="text-small font-semibold text-ink underline underline-offset-4"
      >
        {text.watchOnYouTube}
      </a>
    </div>
  );

  const controls = (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <button
        ref={playPauseRef}
        type="button"
        onClick={togglePlay}
        aria-label={status === "playing" ? text.pause : text.play}
        className={controlClass}
      >
        <Glyph name={status === "playing" ? "pause" : "play"} size="md" />
      </button>
      {total > 0 ? (
        <>
          {/* Capture phase, so the thumb's arrows seek 5 s before the native step. */}
          <div
            onKeyDownCapture={onSeekKey}
            className="flex min-w-0 flex-1 items-center"
          >
            <Slider
              aria-label={text.seek}
              minValue={0}
              maxValue={total}
              step={1}
              value={seekValue}
              onChange={setScrub}
              onChangeEnd={(value) => {
                seekTo(value);
                setScrub(null);
              }}
              className="w-full"
            >
              <SliderTrack className="relative h-11 w-full cursor-pointer">
                {({ state }) => (
                  <>
                    <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 bg-line" />
                    <span
                      className="absolute start-0 top-1/2 h-1 -translate-y-1/2 bg-highlight"
                      style={{ width: `${state.getThumbPercent(0) * 100}%` }}
                    />
                    <SliderThumb
                      inputRef={seekInputRef}
                      className="top-1/2 size-6 rounded-full border-2 border-surface bg-highlight data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-focus data-focus-visible:outline-solid"
                    />
                  </>
                )}
              </SliderTrack>
            </Slider>
          </div>
          <bdi
            dir="ltr"
            aria-hidden="true"
            className="shrink-0 px-2 text-small text-ink-muted tabular-nums"
          >
            {formatTime(seekValue)} / {formatTime(total)}
          </bdi>
        </>
      ) : (
        <span className="flex-1" />
      )}
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? text.unmute : text.mute}
        className={controlClass}
      >
        <Icon icon={muted ? SpeakerSlashIcon : SpeakerHighIcon} />
      </button>
      {device && !device.coarse ? (
        <Slider
          aria-label={text.volume}
          minValue={0}
          maxValue={100}
          step={5}
          value={muted ? 0 : volume}
          onChange={changeVolume}
          className="w-24 shrink-0"
        >
          <SliderTrack className="relative h-11 w-full cursor-pointer">
            {({ state }) => (
              <>
                <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 bg-line" />
                <span
                  className="absolute start-0 top-1/2 h-1 -translate-y-1/2 bg-ink"
                  style={{ width: `${state.getThumbPercent(0) * 100}%` }}
                />
                <SliderThumb className="top-1/2 size-6 rounded-full border-2 border-surface bg-ink data-focus-visible:outline-2 data-focus-visible:outline-offset-2 data-focus-visible:outline-focus data-focus-visible:outline-solid" />
              </>
            )}
          </SliderTrack>
        </Slider>
      ) : null}
      {captions !== "hidden" ? (
        <button
          type="button"
          onClick={toggleCaptions}
          aria-pressed={captions === "on"}
          aria-label={captions === "on" ? text.captionsOff : text.captionsOn}
          className={controlClass}
        >
          <Icon icon={ClosedCaptioningIcon} />
        </button>
      ) : null}
      {device?.fullscreenEnabled ? (
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-pressed={fullscreen}
          aria-label={fullscreen ? text.exitFullscreen : text.fullscreen}
          className={controlClass}
        >
          <Icon icon={fullscreen ? CornersInIcon : CornersOutIcon} />
        </button>
      ) : null}
    </div>
  );

  // The bar sits under the video in both modes, never over it or over
  // YouTube's captions; its height is reserved from the first render (AC-11).
  const bar = (active: boolean) => (
    <div className="flex min-h-14 items-center gap-3 border-t border-line-subtle bg-surface-raised px-2 py-1.5">
      {status === "failed"
        ? failure
        : active && hasPlayer
          ? controls
          : titleRow}
    </div>
  );

  const captionsFallback =
    captionsFailed && hasPlayer ? (
      <a
        href={youTubeWatchUrl(id)}
        className="self-start text-small font-semibold text-ink underline underline-offset-4"
      >
        {text.watchOnYouTube}
      </a>
    ) : null;

  const player = (active: boolean) => (
    // A click on the video focuses the player, so Space and arrows work.
    <div
      ref={active ? stageRef : undefined}
      tabIndex={-1}
      onKeyDown={active ? onKeyDown : undefined}
      className="flex flex-col bg-surface outline-none [&:fullscreen]:justify-center"
    >
      {stage(active)}
      {bar(active)}
      {active ? (
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>
      ) : null}
    </div>
  );

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {mode === "inline" ? player(true) : player(false)}
      {mode === "inline" ? captionsFallback : null}
      {mode === "dialog" ? (
        <MediaDialog
          title={title}
          isOpen={open}
          onOpenChange={closeDialog}
          isKeyboardDismissDisabled={fullscreen}
          closeLabel={text.close}
        >
          {player(true)}
          {captionsFallback ? (
            <div className="p-3">{captionsFallback}</div>
          ) : null}
        </MediaDialog>
      ) : null}
    </div>
  );
}
