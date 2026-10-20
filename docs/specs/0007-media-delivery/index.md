# 0007. Media delivery: Sanity CDN images, a custom YouTube player and a level gated hero clip

**Date**: 2026-10-20
**Status**: In Progress

## Summary

Images, full videos and the silent hero clip each get one shared way to reach visitors. Images are resized and compressed by Sanity's own image CDN (through a small `next/image` loader, so Vercel's image quota is never used), sized per screen, and fade in from a tiny blurred preview. Full videos stay on YouTube but play in the site's own branded player with custom controls, and nothing loads from YouTube until the visitor presses play. The hero clip is a small, already compressed MP4 uploaded in the Studio, and it plays only at the `full` motion level from spec 0005. Everyone else sees its still poster and downloads no video at all. This feature builds the shared pieces and proves them on the design preview page and the home placeholder; later page features place them.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Requirements

**User stories**:
- As a visitor in Yemen on a weak phone or a paid data plan, I want images that are sized for my screen and no video I didn't ask for, so pages open fast and cost me little data.
- As a visitor on a strong device, I want large sharp images, a living hero clip and a video player that feels part of the brand, so the site itself proves the studio's media quality.
- As a visitor who uses a keyboard, a screen reader or captions, I want every video control reachable, labelled in my language and able to show captions, so I can watch the work like anyone else.
- As an editor, I want to upload images, posters, the hero clip and YouTube links in the Studio and be warned when something is too small or too heavy, so I never need a developer to change media.
- As a developer building service, work, home and testimonial pages, I want one image component, one video player and one hero clip component, so no page invents its own media handling.

**Acceptance criteria**:
- **AC-1**: Every `next/image` goes through `images.loader: "custom"` with `images.loaderFile` (`src/sanity/lib/image-loader.ts`, marked `"use client"`, with no imports, because it runs on the server and in the browser). For a `cdn.sanity.io/images/` source, which always carries both `w` and `h`, the loader returns that URL with `w` set to `min(requested width, maxW)`, where `maxW` is the base URL's own `w` (see AC-2, so a picture is never upscaled). It sets `h` to `Math.round(newW × h / w)`, `q=75` and `auto=format`. It keeps every other parameter as is, including `rect` (the crop) and `fit`. Any other source is returned unchanged, with nothing appended. `images.qualities` is `[75]`, and callers never pass `quality`. No page request ever goes to `/_next/image`.
- **AC-2**: `SanityImage` (server component) takes an `imageProjection` result, a `ratio` (a `MediaRatio` key), a required `sizes` string, and optional `lcp`, `alt` override and `className`. It renders a `next/image` with `fill`, cropped to the ratio around the hotspot. The base URL's width is the asset's own width capped at 2560 (read from the asset reference), and its height comes from the shared `ratioValue` map (see Key invariants: one map used by both `MediaFrame` and `sanityImageSrc`). `srcset` widths come from `deviceSizes` `[640, 750, 828, 1080, 1200, 1920, 2048, 2560]` plus `imageSizes` `[64, 128, 256, 384]`, and the loader clamps any width above the base. Its `alt` is the `alt` override when one is given, else the projection's alt in the page language, else `""` when `decorative` is true. With `lcp`, it loads with `loading="eager"` and `fetchPriority="high"`; otherwise it loads lazily. With no asset, it renders nothing.
- **AC-3**: While an image loads, its box shows a blurred preview built from Sanity's `asset->metadata.lqip`, passed explicitly as `placeholder="blur"` plus `blurDataURL`. When `lqip` is missing, the box keeps the `surface-raised` color and no error is shown.
- **AC-4**: Image HTML is the same for every visitor at every motion level. No image is swapped, re requested or resized after hydration because of the level, the connection or the device.
- **AC-5**: The Studio shows a warning (not an error, publishing still works) when an image is narrower than 1600 px, read from the asset reference, on `service.coverImage`, `work.coverImage`, image items in `work.gallery`, `youtubeVideo.poster` and `ambientVideo.poster`.
- **AC-6**: `youtubeVideo` gains `poster: accessibleImage` (optional) and `duration: string` (optional, `m:ss` or `h:mm:ss`, for example `2:45` or `1:02:45`, matched by `/^(?:\d+:[0-5]\d|[0-5]?\d):[0-5]\d$/`, so `1:5:45` is rejected). The duration is for display before play only; while playing, `getDuration()` wins. The `url` rule is replaced by the shared `parseYouTubeId` (AC-7): a URL it can't read is rejected in the Studio, with a message naming the accepted forms. Existing documents stay valid when their URLs parse.
- **AC-7**: `parseYouTubeId` (one function, used by the Studio rule and the renderer) accepts `https://` URLs on `youtube.com`, `www.youtube.com`, `m.youtube.com` (`/watch?v=<id>` and `/embed/<id>`) and `youtu.be/<id>`, with an id of exactly 11 characters from `[A-Za-z0-9_-]`. It rejects Shorts, live and playlist only links, and ignores `t=`, `list=` and every other parameter. Before play, `VideoPlayer` renders on the server: the poster with `alt=""` (the title and play label already name the video), a faceted play `<button>` whose accessible name is `ui.video.play(title)` in the page language, the title, and the duration when set (`<bdi dir="ltr">`, Latin digits). The poster is the Sanity `poster` through `SanityImage` when set. Otherwise, and only for `ratio` `16/9`, it is `https://i.ytimg.com/vi/<id>/hqdefault.jpg` as a plain `next/image` with `unoptimized`. For any other ratio, a missing Sanity poster makes the whole player render nothing, and the page feature that uses that ratio makes `poster` required on its field (see Follow-up). A `<noscript>` link to `https://www.youtube.com/watch?v=<id>` (same tab, `ui.video.watchOnYouTube`) sits beside the button. Before the click, no request goes to `www.youtube.com`, `www.youtube-nocookie.com` or `*.googlevideo.com`. Only `i.ytimg.com` may be requested, and only when no Sanity poster is set.
- **AC-8**: On the first press of play, the play button turns disabled with `aria-busy="true"` and a polite live region says `ui.video.loading`. The page loads `https://www.youtube.com/iframe_api` once (one shared promise per page, reset when it rejects so a later press can retry) and creates the player with `host: "https://www.youtube-nocookie.com"` and `playerVars` `{ controls: 0, disablekb: 1, playsinline: 1, rel: 0, iv_load_policy: 3, fs: <1 on iOS, else 0>, hl: <locale>, cc_lang_pref: <locale>, origin: <page origin> }`, then plays, and focus moves to the play and pause button. The custom controls sit in a bar below the video in both modes (never over the video or YouTube's captions), each target at least 24 × 24 px. They are: a play and pause button; a seek slider (React Aria `Slider`, `step` 1 s, arrow keys move 5 s through `onKeyDown`, `aria-valuetext` from `ui.video.position(elapsed, total)`), with elapsed and total time in Latin digits; a mute button; a volume slider (hidden when `(pointer: coarse)` matches, since iOS ignores volume); a captions button; and a fullscreen button on the player wrapper (hidden when `document.fullscreenEnabled` is false, which is the case on iPhone, where YouTube's native fullscreen is let through with `fs: 1`). Both sliders sit inside `UiProvider`, whose locale already mirrors fill and arrow keys in RTL, so the player adds no flip of its own. When `getDuration()` returns 0 (a live stream), the seek slider and the times are hidden. Every control has a name in the page language from `ui.video.*`. A `div` layer over the iframe toggles play on pointer click; it is not focusable and is `aria-hidden`. The iframe has `tabIndex={-1}` and the video title as its `title`. The fullscreen button's `aria-pressed` follows `fullscreenchange`.
- **AC-9**: Captions start off. Pressing the captions button loads `loadModule("captions")`, then reads `getOption("captions", "tracklist")`: it picks the track in the page language, else the first track, through `setOption("captions", "track", { languageCode })`. Pressing it again turns captions off (`unloadModule("captions")`). Its state is shown with `aria-pressed`. If the tracklist is empty (the video has no captions), the button hides quietly with no error. If those calls throw, or the player has not reported the captions module through `onApiChange` within 3 s of the press, the button is hidden, the error is logged with `console.error`, and a "Watch on YouTube" link (`ui.video.watchOnYouTube`) shows under the player. A Playwright test against real YouTube (tag `@live`, run by hand and before launch) guards these unsupported calls.
- **AC-10**: Shortcuts listen on the player wrapper while focus is inside it: K plays and pauses, M mutes, F toggles fullscreen, and Space and the left and right arrows play and pause and seek 5 s (the right arrow seeks forward in LTR, the left arrow in RTL). Space and the arrows act only when focus is not on a `button`, an `a`, an `input` or a React Aria slider thumb, so those keep their native keys. No shortcut is global, and page scrolling and Lenis keep their keys outside the player.
- **AC-11**: `mode` is `inline` by default: the iframe and the control bar replace the poster inside the same `MediaFrame` box, with the bar's height reserved under it from the first render, so there is no layout shift. With `mode="dialog"`, pressing play opens `Dialog` with a new `size="media"` variant (wide 16/9 up to the viewport, no prose padding or body text wrapper, controlled `isOpen` and `onOpenChange`, no close on an outside click, the video title as the dialog heading) holding a large player that starts playing. Closing it (close button or Escape) destroys the player and returns focus to the play button. While in fullscreen, Escape only exits fullscreen and the dialog stays open. In both modes, if playback has not started 1.5 s after the player is ready (autoplay blocked, common on iOS after the async load), the loading state ends and the play button shows again, enabled.
- **AC-12**: Only one player plays at a time on a page. Starting a player dispatches a `fv:video-play` event on `window` with its id, and every other player pauses. A playing hero clip is not paused by this, since it is silent. On unmount (a route change or the dialog closing), a player removes its `fv:video-play` and `fullscreenchange` listeners, stops its polling timer and calls `destroy()`.
- **AC-13**: One 10 s budget runs from the press of play to `onReady`. If `iframe_api` fails to load, or `onReady` hasn't fired within that time (for example `youtube-nocookie.com` is blocked or hangs), or the player reports `onError` (codes 2, 5, 100, 101, 150), the poster stays. The play button is replaced by `ui.video.unavailable` and a real link to the video on YouTube, and the error is logged with `console.error`. There is never an empty box or a button that does nothing.
- **AC-14**: A new object `ambientVideo` has `mp4: file` (required, `accept: "video/mp4"`, at most 4 MB), `webm: file` (optional, `accept: "video/webm"`, at most 3 MB) and `poster: accessibleImage` (required). Sizes are checked from the file asset's `size` through the Studio client, and an asset whose size or type can't be read fails with a message asking for a new upload. The `mp4` field's description gives the ffmpeg preset (720p, H.264, CRF 28, no audio, 6 to 12 s, `+faststart`).
- **AC-15**: `AmbientVideo` renders its poster on the server through `SanityImage` (passing `lcp` through; the poster is `alt=""` when decorative). The client island's first render uses the server snapshot of the level (`light`), so no video markup exists at hydration. Its effect depends on `useMotionLevel().level`. When the level is `full`, it waits for the window `load` event (or goes straight on when `document.readyState` is already `complete`, as after a client navigation or a back and forward cache restore), then an idle callback. An explicit switch from Light to Full skips the wait. It then adds a `<video muted loop playsInline autoPlay preload="auto" aria-hidden="true">` with no `poster` attribute (the server image already sits underneath), with the `webm` source first (when set) and the `mp4` source second. The video fades in over the image with `opacity` once `playing` fires. At `light` and `still`, no request for the clip file is ever made. While playing, it pauses when less than 25% of it is in the viewport or when the tab is hidden, and resumes when both clear (unless the visitor paused it).
- **AC-16**: For the whole time the clip is mounted at `full` (from the first `playing` event, including auto pauses offscreen or on a hidden tab), a small faceted pause and play toggle sits in its inline end, block end corner, outside the area reserved for hero text. It has at least 3:1 contrast against the video (a `surface` backed chip), is at least 24 × 24 px, is keyboard reachable, has the focus ring from spec 0004, and is named by `ui.heroClip.pause` and `ui.heroClip.play` in the page language. Pausing stops the clip on its current frame and the choice holds for that page view only. When the visitor explicitly switches to `light` or `still`, the video element is removed at once (source cleared and `load()` called so the download stops) and the toggle goes with it.
- **AC-17**: `siteSettings` gains optional `heroClip: ambientVideo` and `showreel: youtubeVideo`, read by `siteSettingsQuery`. The home placeholder shows the hero clip (poster as its LCP element) and the design preview page shows the hero clip, a `SanityImage` set at each ratio, the showreel inline and the showreel in dialog mode, in all four editions. When a field is empty, its block renders nothing.
- **AC-18**: The seed commits `seed/assets/placeholder-clip.mp4` (about 3 s, 320 px wide, under 150 KB, silent) and `seed/assets/placeholder-wide.jpg` (2400 × 1350, under 300 KB). It sets `siteSettings.heroClip` to the clip with `placeholder-wide.jpg` as a decorative poster, and uses `placeholder-wide.jpg` as the cover of `seed.work.portal`, so the blur (AC-3) and the no warning case (AC-5) have a real asset. The existing 1200 px `placeholder.png` stays elsewhere and shows the warning case. Sanity's import writes `size`, `mimeType` and `metadata.lqip` on the new assets itself. `siteSettings.showreel` uses a public Future Vision YouTube URL that you add, titled with `[Test]` / `[تجربة]` prefixes. `npm run seed` stays repeatable.
- **AC-19**: Accessibility at every motion level: axe reports zero violations on the home placeholder and the design preview page, before and after a player starts; every player control and the clip toggle are reachable with Tab in DOM order and show an unclipped focus ring; decorative images have `alt=""` and the clip is `aria-hidden`.
- **AC-20**: Mobile Core Web Vitals stay "good" with media present, using the method in spec 0005 AC-11 (production build, Chromium 412 px, 4x CPU, slow 4G, cache off, median of 5 runs). On the home placeholder in `/ar` and `/en` at each of the three levels, LCP is at most 2500 ms and CLS at most 0.1. At `full`, the clip request starts after the `load` event. At `light` and `still`, zero bytes of video are transferred. No `/_next/image` request appears.
- **AC-21**: The main text stays in the HTML without JavaScript: image `alt` text, video titles and durations are server rendered, and with JavaScript off each video still offers a working link to YouTube.

## Decision

**Chosen option**: Option 1: Sanity CDN images through a `next/image` loader, a click to load YouTube player with custom controls, and a Sanity hosted hero clip gated on the motion level.

Images are served by Sanity's image CDN through one loader and one `SanityImage` component. Full videos play from `youtube-nocookie.com` behind a server rendered branded facade, with fully custom controls on the IFrame Player API. The hero clip is a size checked Sanity file asset that plays only at `full`.

**Implementation skills**: `sanity-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/sanity-best-practices/`, image projections, file validation, TypeGen) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`, server first components and small client islands) · `react-aria-components` (`.claude/skills/react-aria-components/`, the seek and volume sliders and the dialog) · `playwright-best-practices` (`currents-dev/playwright-best-practices-skill`, `.agents/skills/playwright-best-practices/`, request routing for the YouTube stub, the Web Vitals method) · `vitest` (`antfu/skills`, `.agents/skills/vitest/`)

**Calls made in the design** (pick, one line why, runner up):
- **Loader keeps the crop by scaling `h`**: `next/image` passes only a width to a loader, so `SanityImage` builds the cropped base URL (`urlFor(image).width(baseW).height(Math.round(baseW / ratioValue[ratio])).fit("crop").auto("format")`, with `baseW` the asset's own width capped at 2560), and the loader swaps `w` (never above `baseW`) and scales `h` by the same factor. One loader works for every ratio, and nothing is upscaled. The loader file imports nothing, because `loaderFile` runs in the browser too. Runner up: a per ratio `loader` prop on each image (more code at every call site).
- **Quality 75 for everyone**, pinned with `images.qualities: [75]`: one value keeps the HTML identical and is the usual sweet spot for photos with `auto=format` (Sanity picks WebP or AVIF when the browser accepts it). Runner up: 60 for small widths (saves little, softens thumbnails).
- **Widths capped at 2560**: covers 2x density on wide desktop screens without the 3840 step that weighs the most. Runner up: Next's default list with 3840.
- **YouTube thumbnail fallback is `hqdefault.jpg`, 16/9 only, `unoptimized`**: it exists for every video, while `maxresdefault.jpg` returns 404 for some uploads. It is 480 px wide and 4:3 with letterbox bars, which `object-cover` crops away only in a 16/9 frame, so other ratios need a Sanity poster. `unoptimized` stops a `srcset` that would repeat one URL. Runner up: `maxresdefault.jpg` with an `onError` fallback (sharper, but it can flash a broken image).
- **A `<button>` with a `<noscript>` link**, not a link upgraded to a button: no element swap during hydration, so focus is never lost and the markup never mismatches. Runner up: the link swap (shows the YouTube link to everyone with JavaScript on, which isn't wanted).
- **Control bar below the video**, not an overlay that hides itself: it never covers YouTube's captions or the focused control (WCAG 2.4.11), and needs no hide timer. Runner up: an overlay that hides after 3 s (more cinematic, but harder to keep accessible).
- **Time updates by polling `getCurrentTime()` every 250 ms while playing**: the IFrame API has no time update event. Polling stops on pause, end and unmount. Runner up: `requestAnimationFrame` (smoother, but it costs more and wakes the CPU on weak phones).
- **One at a time through a `window` event**, not a shared module registry: it keeps with the no shared mutable state rule and needs no cleanup beyond removing a listener. Runner up: a React context around the page (needs a provider in every layout).
- **Local YouTube API types** in `src/lib/media/youtube-api.ts`, covering only the calls used and narrowed at the boundary: no new dependency for a handful of methods. Runner up: `@types/youtube` (global ambient types, and it lags the API).
- **Clip size checked through the Studio client** (`context.getClient({ apiVersion })` fetching the asset's `size` and `mimeType`): file references, unlike image references, carry no size. Runner up: a Sanity Function that rejects big uploads (more moving parts for one check).
- **Playwright stubs the YouTube API** (`page.route` serves `e2e/fixtures/youtube-iframe-api.js`, a fake `YT.Player` that records calls and fires events): control tests run offline and stay stable. Only the `@live` captions guard (AC-9) touches real YouTube. Runner up: always real YouTube (flaky in CI, and network bound).

## Feature design

**Data model sketch** (Sanity only; nothing goes to Neon):

| Object / document | Field | Type | Required | Rule |
|---|---|---|---|---|
| `accessibleImage` (existing) | `image`, `alt`, `decorative` | unchanged | as in spec 0002 | warning below 1600 px wide where AC-5 lists it (a `minWidthWarning(1600)` helper next to `squareImage`, reading width from the asset reference like `imageRefSize`) |
| `youtubeVideo` (existing) | `url`, `title` | unchanged | yes | as in spec 0002 |
| | `poster` | `accessibleImage` | no | 1600 px warning |
| | `duration` | `string` | no | `/^(?:\d+:[0-5]\d\|[0-5]?\d):[0-5]\d$/` |
| | `url` (rule changed) | `url` | yes | must parse with `parseYouTubeId` (AC-7) |
| `ambientVideo` (new object) | `mp4` | `file` (`accept: "video/mp4"`) | yes | `video/mp4`, at most 4 MB (4 × 1024 × 1024 bytes) |
| | `webm` | `file` (`accept: "video/webm"`) | no | `video/webm`, at most 3 MB |
| | `poster` | `accessibleImage` | yes | 1600 px warning; decorative allowed |
| `siteSettings` (singleton) | `heroClip` | `ambientVideo` | no | |
| | `showreel` | `youtubeVideo` | no | |

Every object is embedded in its parent (1:1). Image and file fields reference Sanity assets (`sanity.imageAsset`, `sanity.fileAsset`, N:1). No uniqueness rules. `imageProjection` in `src/sanity/lib/fragments.ts` gains `"lqip": image.asset->metadata.lqip`. A new `ambientVideoProjection` returns `"mp4": mp4.asset->url, "webm": webm.asset->url, "poster": poster{ <imageProjection> }`. A new `youtubeVideoProjection` returns `url, "title": <title in the page language>, duration, "poster": poster{ <imageProjection> }`. `npm run typegen` runs after the change.

**State transitions**:

Player (per `VideoPlayer` instance):

| From | Event | To |
|---|---|---|
| `idle` (facade) | play pressed | `loading` (button disabled and `aria-busy`, API script and player creation) |
| `loading` | `onReady` and playback starts | `playing` |
| `loading` | `onReady` but not playing 1.5 s later (autoplay blocked) | `ready` (play button enabled again, AC-11) |
| `ready` | play pressed | `playing` |
| `loading` | no `onReady` within 10 s of the press, or `onError` | `failed` (AC-13) |
| `playing` | pause (button, layer, K, Space) or another player's `fv:video-play` | `paused` |
| `paused` | play | `playing` |
| `playing` | `onStateChange` ended | `ended` (controls stay, play restarts from 0) |
| any but `idle` | `onError` | `failed` |
| dialog mode, any | dialog closed | `idle` (player destroyed) |

Hero clip (per `AmbientVideo`): `poster` (server, every level) → at `full` after load (or at once when already loaded) and idle, or at once on an explicit switch to Full → `loading` → `playing` on the `playing` event ↔ `paused` (visitor toggle, or offscreen or tab hidden, the last two resuming on their own) → back to `poster` when the level changes away from `full` (AC-16) or on a `<video>` `error` event (logged, poster stays).

**API surface** (no HTTP endpoints; the module and component surface):

| Name | Kind | Inputs | Output | Where | Errors |
|---|---|---|---|---|---|
| `ratioValue`, `MediaRatio` | constant map and type | none | `{ "16/9": 16/9, "4/3": 4/3, "1/1": 1, "3/4": 3/4 }` | `src/lib/media/ratio.ts` (imported by `MediaFrame` and `sanityImageSrc`) | none |
| `sanityImageLoader` | default export of `loaderFile` (`"use client"`, no imports) | `{ src, width }` | URL string (AC-1) | `src/sanity/lib/image-loader.ts` | non Sanity `src` returned unchanged |
| `sanityImageSrc(image, ratio)` | pure function | `imageProjection` result, `MediaRatio` | cropped base URL at the asset's width capped at 2560, or `null` | `src/sanity/lib/image.ts` | no asset gives `null` |
| `SanityImage` | server component | `image`, `ratio: MediaRatio`, `sizes: string` (req), `lcp?`, `alt?` (override), `className?` | `next/image` or nothing | `src/components/media/sanity-image.tsx` | no asset renders nothing |
| `parseYouTubeId(url)` | pure function, shared with the Studio rule | the `youtubeVideo.url` | 11 character id or `null` (AC-7) | `src/lib/media/youtube.ts` | unknown shape gives `null`, so the block renders nothing |
| `parseDuration(text)`, `formatTime(seconds, locale)` | pure functions | `"m:ss"` or seconds | seconds; `"m:ss"` or `"h:mm:ss"` in Latin digits | `src/lib/media/time.ts` | invalid text gives `null` |
| `loadYouTubeApi()` | client function | none | `Promise<YT>`, one shared promise per page, cleared on rejection | `src/lib/media/youtube-api.ts` | rejects on script `error` (the 10 s budget lives in the player, AC-13) |
| `Dialog` `size="media"` | variant of the existing component | `isOpen`, `onOpenChange`, `title`, `children` | wide 16/9 modal, not dismissable by an outside click | `src/components/ui/dialog.tsx` | none |
| `VideoPlayer` | server component (facade) | `video: youtubeVideoProjection`, `ratio?: MediaRatio` (default `16/9`), `mode?: "inline" \| "dialog"` (default `inline`), `sizes: string`, `locale` | facade plus the client island | `src/components/media/video-player.tsx` | bad URL renders nothing |
| `VideoPlayerClient` | client component (`"use client"`) | `id`, `title`, `mode`, `locale`, the `ui.video` labels | the state machine above, controls, shortcuts | `src/components/media/video-player-client.tsx` | AC-13 |
| `AmbientVideo` | server component | `clip: ambientVideoProjection`, `ratio`, `sizes`, `lcp?`, `locale` | poster plus the client island | `src/components/media/ambient-video.tsx` | no `mp4` renders the poster only; no poster renders nothing |
| `AmbientVideoClient` | client component | `mp4`, `webm?`, `poster` URL, the `ui.heroClip` labels | `<video>` and the toggle at `full` only | `src/components/media/ambient-video-client.tsx` | `<video>` error logs and keeps the poster |
| `minWidthWarning(min)`, `fileAssetRule({ mimeType, maxBytes })` | Studio validation helpers | field value, validation context | `true` or a message | `src/sanity/schemaTypes/shared/validation.ts` | unreadable asset gives the upload again message |

Next config: `images: { loader: "custom", loaderFile: "./src/sanity/lib/image-loader.ts", qualities: [75], deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 2560], imageSizes: [64, 128, 256, 384] }`. `remotePatterns` is removed, because a custom loader never calls the optimizer.

Dictionary keys (both languages, in `src/lib/i18n/dictionaries/`): `ui.video.play(title)`, `ui.video.loading`, `ui.video.position(elapsed, total)`, `ui.video.pause`, `ui.video.mute`, `ui.video.unmute`, `ui.video.volume`, `ui.video.seek`, `ui.video.captionsOn`, `ui.video.captionsOff`, `ui.video.fullscreen`, `ui.video.exitFullscreen`, `ui.video.close`, `ui.video.duration(text)`, `ui.video.unavailable`, `ui.video.watchOnYouTube`, `ui.heroClip.pause`, `ui.heroClip.play`.

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| `SanityImage` | image URL, crop, focal point | `image.asset`, `image.crop`, `image.hotspot` through `@sanity/image-url` |
| `SanityImage` | ratio | `ratio` prop, the same key the wrapping `MediaFrame` gets, turned into a number by `ratioValue` |
| `SanityImage` | base width (the largest size served) | asset width from the asset reference, capped at 2560 |
| `SanityImage` | `sizes` | required prop from each caller (the page knows its layout) |
| `SanityImage` | alt | `alt` prop override (the player and clip pass `""`), else `imageProjection.alt` in `$locale`, else `""` when `decorative` |
| `SanityImage` | blur preview | `image.asset->metadata.lqip` |
| `SanityImage` | eager or lazy | `lcp` prop, set by the page for its LCP image only |
| loader | width | `next/image` `width` from `deviceSizes`/`imageSizes`, clamped to the base URL's `w` |
| loader | quality | fixed 75 (`images.qualities: [75]`) |
| `VideoPlayer` | video id | `parseYouTubeId(youtubeVideo.url)` |
| `VideoPlayer` | title | `youtubeVideo.title` in the page language |
| `VideoPlayer` | duration on the poster | `youtubeVideo.duration` (hidden when empty) |
| `VideoPlayer` | total and elapsed time while playing | `player.getDuration()`, `player.getCurrentTime()` |
| `VideoPlayer` | seek slider shown | `player.getDuration() > 0` |
| `VideoPlayer` | slider spoken value | `ui.video.position(formatTime(elapsed), formatTime(total))` |
| `VideoPlayer` | poster | `youtubeVideo.poster`, else (16/9 only) `i.ytimg.com/vi/<id>/hqdefault.jpg` |
| `VideoPlayer` | `hl`, `cc_lang_pref` | the edition's `locale` (spec 0003) |
| `VideoPlayer` | captions track | `getOption("captions", "tracklist")`: the page language track, else the first |
| `VideoPlayer` | `fs` player var | `1` when the device is iOS (`/iPad\|iPhone\|iPod/` in `navigator.userAgent`, or `MacIntel` with touch points), else `0` |
| `VideoPlayer` | `origin` | `window.location.origin` at player creation |
| `VideoPlayer` | text direction for seek keys | `dir` from the edition's `locale` through spec 0003's edition helpers (`ar` is `rtl`, `en` is `ltr`) |
| `VideoPlayer` | control labels | `ui.video.*` dictionary keys |
| `VideoPlayer` | volume slider shown | `matchMedia("(pointer: coarse)")` |
| `VideoPlayer` | fullscreen button shown | `document.fullscreenEnabled` |
| `AmbientVideo` | clip URLs | `ambientVideo.mp4.asset->url`, `webm.asset->url` |
| `AmbientVideo` | whether to play | `useMotionLevel().level === "full"` (spec 0005) |
| `AmbientVideo` | when to start loading | window `load` event (or at once when `document.readyState` is `complete`), then `requestIdleCallback` (`setTimeout` 200 ms where it is missing); at once on an explicit switch to Full |
| `AmbientVideo` | in view | `IntersectionObserver` with `threshold: 0.25` |
| `AmbientVideo` | toggle labels | `ui.heroClip.*` |
| Studio rule | image width | asset reference (`image-<hash>-<w>x<h>-<ext>`) |
| Studio rule | file size and type | `*[_id == $ref][0]{ size, mimeType }` through `context.getClient({ apiVersion: "2025-01-01" })` |
| Home and preview | hero clip, showreel | `siteSettingsQuery` → `heroClip`, `showreel` |
| Seed | showreel URL | a public Future Vision video URL you add (owed, see Follow-up) |

**Key invariants**:
- Nothing on the site requests `/_next/image`; every Sanity image URL carries `auto=format`.
- `SanityImage` and `MediaFrame` always get the same `ratio` key, and both read the one `ratioValue` map in `src/lib/media/ratio.ts`, so the crop matches the box and nothing shifts.
- No Sanity image is ever requested wider than its own asset.
- Media HTML never differs by motion level, connection or device. Only client islands react to the level, and only by adding or removing video, never by swapping images.
- No request to a YouTube host other than `i.ytimg.com` happens before a visitor presses play.
- No clip file request happens unless the level is `full`.
- No module outside `src/components/media/` and `src/lib/media/` talks to the YouTube API. GSAP and Lenis stay out of media code (spec 0005's lazy boundary holds).
- Every media block that has nothing to show renders nothing: no empty frame, no dead button, no link to `#`.
- All times and durations use Latin digits and sit in a left to right isolate.

**Security model**: public, anonymous pages; no personal data. Media comes from Sanity's public CDN and from YouTube. Choosing to play loads YouTube from `youtube-nocookie.com`, which sets no tracking cookie until playback, and the press of play is the visitor's choice to load it, so feature 21's consent banner does not gate it. Feature 21 lists YouTube as a third party in the cookie and privacy text. The IFrame API script comes from `www.youtube.com`. When a Content Security Policy is added, it needs `script-src https://www.youtube.com`, `frame-src https://www.youtube-nocookie.com`, `img-src https://cdn.sanity.io https://i.ytimg.com data:` (`data:` for the blur previews) and `media-src https://cdn.sanity.io` (Follow-up). The `postMessage` traffic stays inside the API, with `origin` set.

**Configuration required**: none. No environment variables and no new runtime dependencies (`next/image`, `@sanity/image-url` and `react-aria-components` are installed). The seed needs ffmpeg once, on one machine, to make the placeholder clip; the command lives in the build plan.

**Critical test scenarios**:
- Happy path, images: on the design preview page, every Sanity image's `src` and `srcset` point at `cdn.sanity.io` with `auto=format`, `q=75` and widths from the configured list; no request matches `/_next/image`; a decorative image has `alt=""`; the blur preview shows before load, verifies **AC-1**, **AC-2**, **AC-3**
- Loader unit tests: for all four ratios `h` is `Math.round` of the scaled value, `rect` and `fit` kept, a width above the base `w` clamped, non Sanity sources unchanged with nothing appended; `sanityImageSrc` never exceeds the asset width, verifies **AC-1**, **AC-2**
- URL parser tests: every accepted form gives the 11 character id; Shorts, live, playlist only and short ids give `null`; the Studio rule and the renderer agree, verifies **AC-6**, **AC-7**
- Same HTML: the image markup is byte identical at `full`, `light` and `still`, and no image is requested twice, verifies **AC-4**
- Studio rules: schema tests for the 1600 px warning, the duration pattern, the 4 MB and 3 MB limits, the wrong mime type and the unreadable asset, verifies **AC-5**, **AC-6**, **AC-14**
- Player before play: with requests recorded, loading the preview page makes no request to `youtube.com`, `youtube-nocookie.com` or `googlevideo.com`; with JavaScript disabled, the `<noscript>` link to the YouTube watch URL shows; the poster has `alt=""`; a non 16/9 player without a Sanity poster renders nothing, verifies **AC-7**, **AC-21**
- Player with the stubbed API: play shows the busy state, loads the API once for two players, and moves focus to the play and pause button; play, pause, seek by slider and arrows, mute, volume and fullscreen call the stub as expected; the slider's `aria-valuetext` reads the position text; in `/ar` the left arrow seeks forward and the slider fills from the right (no double flip); a stub duration of 0 hides the seek slider; starting the second player pauses the first; navigating away calls `destroy`, verifies **AC-8**, **AC-10**, **AC-12**
- Captions: the stub records `loadModule`, the tracklist read and `setOption` with the page language track; with no page language track the first track is used; an empty tracklist hides the button with no `console.error`; when the stub throws, the button hides and the YouTube link shows; the `@live` test runs the same flow on real YouTube, verifies **AC-9**
- Dialog mode: play opens the `media` dialog titled with the video title and plays; an outside click does not close it; Escape in fullscreen only exits fullscreen; Escape again closes it, the stub's `destroy` is called and focus is back on the play button; with autoplay blocked in the stub, the play button shows again inline and in the dialog, verifies **AC-11**
- Failure case: the `iframe_api` route aborted, then a stub that never fires `onReady` (10 s, with a mocked clock), then a stub `onError(150)`: each time the poster stays, the unavailable text and a real YouTube link show and `console.error` is logged; after the aborted load, a second press retries, verifies **AC-13**
- Hero clip by level: at `full` (cookie), the clip request starts after `load`, the video plays with no `poster` attribute and no second image request, and the toggle pauses it; scrolled out of view it pauses, the toggle stays, and it resumes; after a client navigation back to home it starts without waiting for a new `load`; at `light` (cookie) and `still` (reduced motion emulated), no request for `.mp4` or `.webm` is made and no toggle exists; switching to Light while it plays removes the video, and switching back to Full starts it at once, verifies **AC-15**, **AC-16**
- Content wiring: with `heroClip` and `showreel` set, the home placeholder and the preview show them in all four editions; with both cleared, neither renders a box, verifies **AC-17**, **AC-18**
- Accessibility: axe zero violations on home and preview at each level, before and after play; Tab reaches every control and the clip toggle with a visible ring, verifies **AC-19**
- Web Vitals: the spec 0005 method on the home placeholder in `/ar` and `/en` at the three levels, LCP at most 2500 ms, CLS at most 0.1, zero video bytes at `light` and `still`, verifies **AC-20**
- Auth/permission: not applicable (public read only media); editors change media only through the Studio, whose access is unchanged.

## Build plan

Tracer Bullet: the first slice runs one real image from the Studio through the loader to the page in all four editions; each later slice adds one media kind end to end (schema, seed, component, page, both languages, tests) before the next.

1. Image thread. Add `src/lib/media/ratio.ts` (`ratioValue`, `MediaRatio`) and make `MediaFrame` import it; add `src/sanity/lib/image-loader.ts` (`"use client"`, no imports) and the `images` config (`loader: "custom"`, loader file, `qualities`, widths; drop `remotePatterns`); add `sanityImageSrc` to `src/sanity/lib/image.ts`; add `lqip` to `imageProjection` and run `npm run typegen`; build `SanityImage` in `src/components/media/`; add `seed/assets/placeholder-wide.jpg` and use it as the portal work cover; show the seed covers at every ratio on the design preview page; Vitest loader and `sanityImageSrc` tests; Playwright checks for `src`, `srcset`, no `/_next/image`, alt, the blur and the same markup at each level, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**
2. Studio rules and content. Add `minWidthWarning` and `fileAssetRule`; add `parseYouTubeId` to `src/lib/media/youtube.ts` with its tests and use it as the `youtubeVideo.url` rule; add `poster` and `duration` to `youtubeVideo`; add the `ambientVideo` object and register it; add `heroClip` and `showreel` to `siteSettings`; apply the 1600 px warning to the fields in AC-5; add `ambientVideoProjection` and `youtubeVideoProjection` and read both in `siteSettingsQuery`; `npm run typegen`; make the placeholder clip (`ffmpeg -f lavfi -i testsrc2=size=320x180:rate=24 -t 3 -c:v libx264 -crf 32 -pix_fmt yuv420p -an -movflags +faststart seed/assets/placeholder-clip.mp4`, check it is under 150 KB) and add it plus the showreel to the seed; schema tests, satisfies **AC-5**, **AC-6**, **AC-14**, **AC-17**, **AC-18**
3. Hero clip thread. Build `AmbientVideo` and `AmbientVideoClient` (server snapshot first render, level gate, load or already loaded and idle start, no `poster` attribute, sources, fade in, viewport and tab pause, the persistent toggle, removal on an explicit level change and immediate start on a switch to Full); add the `ui.heroClip` keys in both languages; put the clip on the home placeholder (poster as `lcp`) and on the design preview page; Playwright checks at the three levels in all four editions, satisfies **AC-15**, **AC-16**, **AC-17**
4. Player thread, inline. Add `src/lib/media/time.ts` and `youtube-api.ts` with Vitest tests; build the `VideoPlayer` server facade (poster with `alt=""`, play `<button>`, the `<noscript>` link, title, duration, the reserved bar height) and `VideoPlayerClient` (the state machine with the busy state and one 10 s budget, API load with retry, player creation, focus to the play and pause button, the control bar below the video, play and pause, seek and volume sliders, live stream hiding, mute, fullscreen with the iOS `fs` rule, the click layer, polling, one at a time, the unmount cleanup list, the autoplay blocked fallback, failure); add the `ui.video` keys in both languages; add the YouTube stub fixture and its `page.route`; show the showreel inline on the design preview page; Playwright checks for no early requests, no JavaScript, controls, RTL seek, one at a time and failure, satisfies **AC-7**, **AC-8**, **AC-11**, **AC-12**, **AC-13**, **AC-21**
5. Captions, shortcuts and dialog. Add the captions toggle with the tracklist pick, the quiet hide for videos without captions, and the 3 s check and fallback; the focus scoped shortcuts on the wrapper; and `mode="dialog"` with the new `Dialog` `size="media"` variant (controlled, not dismissable by an outside click, video title as heading, Escape exits fullscreen first) and destroy on close; show the showreel in dialog mode on the preview page; Playwright checks with the stub, plus the `@live` captions test (excluded from CI with `--grep-invert @live`), satisfies **AC-9**, **AC-10**, **AC-11**
6. Accessibility, Web Vitals and docs. axe at each level before and after play on home and preview; extend `e2e/motion-vitals.spec.ts` (or add `e2e/media-vitals.spec.ts`) for media at the three levels with the video byte checks; add a Media section to `design.md` (components, ratios, `sizes` guidance, poster and clip rules, the ffmpeg preset), satisfies **AC-19**, **AC-20**

## Consequences

**Positive**:
- No Vercel image transformations at all, so the Hobby limit in spec 0001 stops being a risk for images, and Pro billing never counts them.
- Slow and weak visitors download no video and get images sized to their screen, through the same level every other feature reads.
- One image component, one player and one clip component for features 9, 12, 13, 14, 16 and 17.
- YouTube's cost stays off every page until someone presses play.

**Negative / tradeoffs**:
- Fully custom controls are the largest piece of client code on the site so far, and they need careful accessibility work in both directions.
- The captions toggle relies on IFrame API calls YouTube does not document. They could break without notice, and the fallback then sends viewers who need captions to YouTube.
- YouTube still shows its own overlays (title bar on pause, end screen suggestions within the channel) that custom controls can't hide.
- Sanity does not transcode video, so the hero clip's light version is the poster, not a smaller clip, and editors must compress clips before upload. The 4 MB limit protects visitors, but a careless upload can still look poor.
- Clip and image bandwidth count against the Sanity plan's CDN quota.
- `next/image` with a global loader means any future local or statically imported image under `public/` is served unresized unless a page passes its own `loader`.
- On iPhone there is no custom fullscreen and no volume control; YouTube's own fullscreen button shows there instead, so the player looks slightly different on iOS.

**Neutral**:
- `remotePatterns` leaves `next.config.ts`; the loader is now the only image path.
- `imageProjection` gains one dereference, which changes TypeGen output for every query that uses it.
- The design preview page grows a Media section.

## Follow-up

- [ ] Add a public Future Vision YouTube URL to `siteSettings.showreel` in `seed/seed.ndjson` (build plan step 2 leaves the line ready; until it is filled in, the seed and AC-18 are owed).
- [ ] Feature 21 (analytics and consent): list YouTube (`youtube-nocookie.com`, loaded on play) and the Sanity CDN in the cookie and privacy text.
- [ ] When a Content Security Policy is added (feature 22 or earlier), include the YouTube and Sanity hosts listed in the Security model, next to the motion head script hash from spec 0005.
- [ ] Any feature that shows a YouTube video at a ratio other than 16/9 (for example a square testimonial): make `poster` required on that field, since the YouTube thumbnail fallback is 16/9 only.
- [ ] Features 9, 13 and 16: pass a real `sizes` per layout and mark exactly one `lcp` image per page; feature 16 builds the home hero on `siteSettings.heroClip` and `showreel`; feature 17 uses the clip's poster as its static fallback.
- [ ] Feature 13 or 16: decide on `VideoObject` structured data (it needs `uploadDate` and a description, which `youtubeVideo` does not carry yet).
- [ ] Run the `@live` captions test before launch (feature 22) and after any reported YouTube player change.
- [ ] Revisit Mux for the hero clip if field data from feature 21 shows clip quality or size complaints, or if editors struggle with the compression step.
