# Media (images, the hero clip, the YouTube player)

## Overview

How images and video reach visitors. Governed by [spec 0007](../../../docs/specs/0007-media-delivery/index.md). Every image goes through Sanity's CDN (never `/_next/image`), the hero clip plays only at the `full` motion level, and full videos play from YouTube in the site's own player, loaded only when the visitor presses play.

## Key files

| File | Owns |
|---|---|
| `ratio.ts` | `ratioValue` and `MediaRatio`, the one ratio map. `MediaFrame` sizes its box and `sanityImageSrc` crops from it, so nothing shifts |
| `asset-ref.ts` | `imageRefSize()`, the width and height read from an image asset `_ref` (no fetch). Used by the Studio width warning and `sanityImageSrc` |
| `youtube.ts` | `parseYouTubeId()` and `youTubeWatchUrl()`, the one YouTube URL reader shared by the Studio rule and the player |
| `youtube-api.ts` | The YouTube IFrame Player API, typed for only the calls the player uses, loaded on the first press of play. Browser only |
| `time.ts` | `durationPattern`, `parseDuration()`, `formatTime()`. Latin digits in both languages |
| `../../components/media/sanity-image.tsx` | `SanityImage`, every Sanity image on the site (server rendered, blurred `lqip` preview, `lcp` for the one eager image) |
| `../../components/media/ambient-video.tsx` | `AmbientVideo`, the silent hero clip: server rendered poster, clip over it from `ambient-video-client.tsx` at `full` only |
| `../../components/media/video-player.tsx` | `VideoPlayer`, the YouTube facade (poster, title, duration, no JavaScript link), `inline` or `dialog` mode; controls in `video-player-client.tsx` |
| `../../sanity/lib/image-loader.ts` | The one `next/image` loader (`images.loaderFile`); only picks a smaller width from the cropped base URL |

## Commands

```bash
npm run test:e2e:live   # the @live Playwright checks that reach the real YouTube (desktop only)
```

`npm run test:e2e` leaves `@live` tests out (`grepInvert` in `playwright.config.ts`); the normal runs use the stubbed API in `e2e/fixtures/youtube-iframe-api.js`.

## Conventions

- Show a Sanity image only through `SanityImage`, inside a `MediaFrame` given the same `ratio`. Read it with `imageProjection` from `src/sanity/lib/fragments.ts`; videos use `youtubeVideoProjection` and `ambientVideoProjection`.
- Pass `sizes` from the page (it knows its layout). Mark at most one image per page `lcp`; everything else stays lazy.
- Image markup is the same for every visitor and motion level; only the clip depends on the level.
- Nothing loads from YouTube before play: only the `i.ytimg.com` thumbnail, and only for a 16/9 frame without a Sanity poster.
- A missing asset, poster, title or unparsable URL renders nothing, never an empty box.
- Player and clip text comes from the dictionaries (`ui.video`, `ui.heroClip`); times sit in a left to right isolate.

## Related specs

- [0007 Media delivery](../../../docs/specs/0007-media-delivery/index.md)
- [0005 Motion and adaptive performance](../../../docs/specs/0005-motion-adaptive-performance/index.md) (the motion levels that gate the clip)

_Drafted by /sync from the introducing change, worth a quick human pass._
