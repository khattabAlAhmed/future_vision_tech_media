// A stand in for https://www.youtube.com/iframe_api (spec 0007). Tests serve
// it with page.route, so the player runs offline and every call is recorded
// in window.__ytCalls. Behavior is set before the page loads, through
// window.__ytStub:
//   duration         seconds, 0 for a live stream (default 165)
//   readyDelay       ms before onReady (default 200)
//   neverReady       true: onReady never fires
//   errorCode        a number: onError fires right after onReady
//   autoplayBlocked  true: the first playVideo (from onReady) does nothing
//   captions         "ok" (default), "throw" or "silent" (never reports)
//   captionsPreloaded true: the module is reported right after onReady,
//                    before any press, as real YouTube does
//   tracks           the captions tracklist (default ar and en)
(() => {
  const stub = Object.assign(
    {
      duration: 165,
      readyDelay: 200,
      neverReady: false,
      errorCode: null,
      autoplayBlocked: false,
      captions: "ok",
      captionsPreloaded: false,
      tracks: [{ languageCode: "ar" }, { languageCode: "en" }],
    },
    window.__ytStub || {},
  );
  window.__ytCalls = window.__ytCalls || [];
  window.__ytPlayers = window.__ytPlayers || 0;

  class Player {
    constructor(target, options) {
      window.__ytPlayers += 1;
      this.options = options;
      this.events = options.events || {};
      this.state = -1;
      this.time = 0;
      this.startedAt = 0;
      this.muted = false;
      this.volume = 100;
      this.modules = [];
      this.plays = 0;
      this.record("new", {
        videoId: options.videoId,
        host: options.host,
        playerVars: options.playerVars,
      });
      const iframe = document.createElement("iframe");
      iframe.setAttribute("srcdoc", "<body style='background:#000'></body>");
      iframe.dataset.ytStub = options.videoId;
      target.replaceWith(iframe);
      this.iframe = iframe;
      if (!stub.neverReady) {
        setTimeout(() => {
          if (this.destroyed) return;
          this.events.onReady?.({ target: this });
          if (stub.captionsPreloaded) {
            this.modules.push("captions");
            this.events.onApiChange?.({ target: this });
          }
          if (stub.errorCode !== null) {
            this.events.onError?.({ target: this, data: stub.errorCode });
          }
        }, stub.readyDelay);
      }
    }
    record(name, args) {
      window.__ytCalls.push({ name, args: args === undefined ? null : args });
    }
    setState(state) {
      this.state = state;
      this.events.onStateChange?.({ target: this, data: state });
    }
    playVideo() {
      this.record("playVideo");
      this.plays += 1;
      if (stub.autoplayBlocked && this.plays === 1) return;
      this.startedAt = Date.now() - this.time * 1000;
      this.setState(1);
    }
    pauseVideo() {
      this.record("pauseVideo");
      this.time = this.getCurrentTime();
      this.setState(2);
    }
    seekTo(seconds, allowSeekAhead) {
      this.record("seekTo", [seconds, allowSeekAhead]);
      this.time = seconds;
      this.startedAt = Date.now() - seconds * 1000;
    }
    mute() {
      this.record("mute");
      this.muted = true;
    }
    unMute() {
      this.record("unMute");
      this.muted = false;
    }
    isMuted() {
      return this.muted;
    }
    setVolume(volume) {
      this.record("setVolume", volume);
      this.volume = volume;
    }
    getVolume() {
      return this.volume;
    }
    getCurrentTime() {
      if (this.state !== 1) return this.time;
      return Math.min(
        (Date.now() - this.startedAt) / 1000,
        stub.duration || Infinity,
      );
    }
    getDuration() {
      return stub.duration;
    }
    getPlayerState() {
      return this.state;
    }
    getIframe() {
      return this.iframe;
    }
    loadModule(name) {
      this.record("loadModule", name);
      if (stub.captions === "throw") throw new Error("stub: loadModule failed");
      if (stub.captions === "silent") return;
      setTimeout(() => {
        this.modules.push(name);
        this.events.onApiChange?.({ target: this });
      }, 50);
    }
    unloadModule(name) {
      this.record("unloadModule", name);
      this.modules = this.modules.filter((item) => item !== name);
    }
    getOptions() {
      return this.modules.slice();
    }
    getOption(module, option) {
      this.record("getOption", [module, option]);
      return option === "tracklist" ? stub.tracks : undefined;
    }
    setOption(module, option, value) {
      this.record("setOption", [module, option, value]);
    }
    destroy() {
      this.record("destroy");
      this.destroyed = true;
      this.iframe.remove();
    }
  }

  window.YT = { Player, PlayerState: { ENDED: 0, PLAYING: 1, PAUSED: 2 } };
  setTimeout(() => window.onYouTubeIframeAPIReady?.(), 0);
})();
