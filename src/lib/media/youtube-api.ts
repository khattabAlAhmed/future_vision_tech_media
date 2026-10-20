// The YouTube IFrame Player API, loaded on the first press of play
// (spec 0007, AC-8). Only the calls the player uses are typed here, and the
// global is narrowed at the boundary. Browser only.

export const YouTubeState = {
  unstarted: -1,
  ended: 0,
  playing: 1,
  paused: 2,
  buffering: 3,
  cued: 5,
} as const;

export interface YouTubePlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  mute(): void;
  unMute(): void;
  isMuted(): boolean;
  setVolume(volume: number): void;
  getVolume(): number;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getIframe(): HTMLIFrameElement;
  // The captions module calls are not in YouTube's documentation (AC-9).
  loadModule(name: string): void;
  unloadModule(name: string): void;
  getOptions(module?: string): string[];
  getOption(module: string, option: string): unknown;
  setOption(module: string, option: string, value: unknown): void;
  destroy(): void;
}

export interface YouTubePlayerOptions {
  videoId: string;
  host: string;
  width: string;
  height: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady?: () => void;
    onStateChange?: (event: { data: number }) => void;
    onError?: (event: { data: number }) => void;
    onApiChange?: () => void;
  };
}

export interface YouTubeApi {
  Player: new (
    target: HTMLElement,
    options: YouTubePlayerOptions,
  ) => YouTubePlayer;
}

export const youTubeApiUrl = "https://www.youtube.com/iframe_api";

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
  }
}

function readApi(): YouTubeApi | null {
  const yt: unknown = (window as unknown as { YT?: unknown }).YT;
  if (typeof yt !== "object" || yt === null) return null;
  const player = (yt as { Player?: unknown }).Player;
  return typeof player === "function" ? (yt as YouTubeApi) : null;
}

// One load per page. A failed load clears it, so a later press retries.
let pending: Promise<YouTubeApi> | null = null;

export function loadYouTubeApi(): Promise<YouTubeApi> {
  const ready = readApi();
  if (ready) return Promise.resolve(ready);
  pending ??= new Promise<YouTubeApi>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      const api = readApi();
      if (api) resolve(api);
      else reject(new Error("The YouTube API loaded without a Player."));
    };
    const script = document.createElement("script");
    script.src = youTubeApiUrl;
    script.async = true;
    script.onerror = () => {
      script.remove();
      reject(new Error("The YouTube API script failed to load."));
    };
    document.head.append(script);
  }).catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}

/** iPhone, iPod and iPad (which reports itself as a Mac with touch). */
export function isIos(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}
