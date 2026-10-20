# Verify: Media delivery · spec 0007 · updated 2026-10-20 (AC-9 revised)
_Steps derived from spec 0007 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones. Run `npm run seed` first; the preview page is `/<edition>/design` (dev and Preview only)._

## UI / manual
- [ ] Open `/en/design`, Media section: every image `src` and `srcset` URL is `cdn.sanity.io/images/...` with `auto=format` and `q=75`; DevTools Network shows no `/_next/image` request → AC-1
- [ ] On the same images, the largest `srcset` entry asks for `w=2400` (the seed asset's width), never more → AC-1, AC-2
- [ ] The four ratio images (16/9, 4/3, 1/1, 3/4) fill their boxes with no stretch or shift, cropped around the same point → AC-2
- [ ] Throttle to Slow 4G with cache off: a blurred preview shows in each box before the image arrives → AC-3
- [ ] Load `/en/design` with the `fv_motion` cookie at `full`, then `light`, then reduced motion (still): the image tags in the HTML are identical, and no image is requested twice → AC-4
- [ ] In the Studio, open the `[Test] Sample Company` work or any service, upload a 1200 px image as the cover: a yellow warning names the width, and Publish still works. Upload the 2400 px seed image: no warning. Same on a gallery image, a `youtubeVideo.poster` and the hero clip poster → AC-5
- [ ] In site settings, Media group, Showreel: set Duration to `1:5:45` → error; `2:45` and `1:02:45` → accepted. Paste a Shorts, live or playlist link → error naming the accepted forms; `youtu.be/<id>` → accepted → AC-6, AC-7
- [ ] In the Hero clip field, upload a 5 MB MP4 → error giving the 4 MB limit; upload a `.mov` renamed `.mp4` → error naming the type; the MP4 description shows the ffmpeg preset → AC-14
- [ ] With DevTools Network recording, load `/en/design` and scroll to the players: no request to `youtube.com`, `youtube-nocookie.com` or `googlevideo.com`; only `i.ytimg.com` for the thumbnail → AC-7
- [ ] The poster has `alt=""`; the play button is named "Play video: [Test] Studio showreel"; title and "2:45" show under the video. In `/ar`, the duration reads left to right with Latin digits → AC-7
- [ ] Press play on the inline player: the button turns busy, "Loading the video…" is announced, then focus lands on the Pause control in the bar below the video → AC-8
- [ ] In the bar: pause, play, drag and arrow the seek slider (arrows move 5 s; a screen reader reads "0:05 of 2:45"), mute, volume, fullscreen (pressed state follows). Every target is at least 24 × 24 px → AC-8
- [ ] In `/ar/design`, the seek fill grows from the right and the left arrow seeks forward → AC-8, AC-10
- [ ] With the captioned seed showreel, press play: the captions button appears with no press, pressed if YouTube already shows captions (then in the page language), else unpressed. Press it: captions in the page language show and the button is pressed; press again: they turn off. No YouTube link, no `[media]` error in the console → AC-9
- [ ] Point the showreel (in a draft) at a video without captions and press play: no captions button, no error, no YouTube link → AC-9
- [ ] With captions on, let the video end and play again: captions and the pressed button stay. Open the dialog player, turn captions on, close and reopen it: the button is hidden until YouTube reports again → AC-9
- [ ] Focus inside the player: K plays and pauses, M mutes, F toggles fullscreen, Space and arrows act only off a button or slider. Focus outside the player: K and M do nothing → AC-10
- [ ] Press play on the dialog mode player: a wide dialog titled with the video opens and plays; a click on the backdrop does not close it; Escape (or the close button) closes it, the video stops, focus returns to the play button. In fullscreen, Escape only exits fullscreen → AC-11
- [ ] Play the inline player, then the dialog player: the inline one pauses. Navigate home: the player is destroyed (no audio continues) → AC-12
- [ ] Block `www.youtube.com/iframe_api` in DevTools and press play: the poster stays, "This video can't play here right now." and a working YouTube link replace the button, and the console logs the error → AC-13
- [ ] With the `fv_motion` cookie at `full`, load `/en`: the clip starts only after the page's load event, fades in over the poster, has no `poster` attribute, and a pause toggle shows in the bottom corner (inline end). Scroll it away: it pauses; scroll back: it resumes → AC-15, AC-16
- [ ] At `light` (cookie) and with reduced motion (still): no `.mp4` or `.webm` request at all, no toggle → AC-15
- [ ] While the clip plays, switch Motion to Light: the video disappears at once and its download stops; switch back to Full: it starts at once → AC-16
- [ ] All four editions (`/ar`, `/en`, `/sa`, `/sa-en`) show the hero clip on home and the image set, clip, inline and dialog players on the preview page. Clear `heroClip` and `showreel` in a draft: neither leaves an empty box → AC-17
- [ ] Turn JavaScript off: each video on the preview page still shows a "Watch on YouTube" link to the watch page → AC-21

## Commands
- [ ] `npm test` → all pass, including the loader, `sanityImageSrc`, `parseYouTubeId`, time, API loader, schema and seed tests → AC-1, AC-2, AC-5, AC-6, AC-7, AC-14, AC-18
- [ ] `npx playwright test e2e/media-images.spec.ts e2e/media-clip.spec.ts e2e/media-player.spec.ts e2e/media-a11y.spec.ts` → all pass on mobile and desktop → AC-1 to AC-17, AC-19, AC-21
- [ ] `npx playwright test --config playwright.prod.config.ts --project=vitals --no-deps` → six cases pass: LCP ≤ 2500 ms, CLS ≤ 0.1, no clip bytes at light and still, the clip after load at full, no `/_next/image` → AC-20
- [ ] `npm run test:e2e:live` → the captions guard on real YouTube passes with the captioned seed showreel → AC-9 (pending: blocked until you add a captioned Future Vision video to `siteSettings.showreel`; record the date and result here when it runs)
- [ ] `ls -l seed/assets/placeholder-clip.mp4 seed/assets/placeholder-wide.jpg` → under 150 KB and under 300 KB; `npm run seed` runs again cleanly → AC-18

## Value sourcing
- [ ] Ratio: change a `MediaFrame` and `SanityImage` pair to `3/4`: the URL's `h` becomes `round(w × 4 / 3)` and the box matches → `ratioValue`
- [ ] Base width: an asset narrower than 2560 serves at most its own width; a wider one caps at 2560 → asset reference width
- [ ] Alt: switch `/en` to `/ar` on a non decorative cover: the alt changes language; mark it decorative: `alt=""` → `imageProjection.alt` in `$locale`
- [ ] Blur: remove an asset's `lqip` (or use a file without metadata): the box stays `surface-raised`, no error → `metadata.lqip`
- [ ] Video id: change the showreel URL to the `youtu.be` form: the same video plays → `parseYouTubeId`
- [ ] Total time while playing comes from the player, not the Studio: set the Studio duration to a wrong value, play: the bar shows the real length → `getDuration()`
- [ ] `hl` and `cc_lang_pref`: in `/ar`, the player is created with `ar`; in `/en`, with `en` → edition locale
- [ ] `fs`: emulate an iPhone: `fs: 1` and no custom fullscreen button; desktop: `fs: 0` → iOS check
- [ ] Volume slider: emulate a touch phone (coarse pointer): no volume slider → `(pointer: coarse)`
- [ ] Whether the clip plays: Auto on a weak device (DevTools CPU 6x plus Slow 3G, then reload): level `light`, no clip → `useMotionLevel().level`
- [ ] Clip start: on a client navigation back to home at full, the clip starts without a new load event → `document.readyState`
- [ ] Studio file size: the size check reads the asset document, not the file name → `*[_id == $ref][0]{ size, mimeType }`
- [ ] Captions button: it appears only after YouTube reports the module, and starts pressed only when YouTube already shows a track → `onApiChange`, `getOption("captions", "track")`

## Acceptance-criteria coverage
- AC-1, AC-2, AC-3, AC-4: UI steps 1 to 5, `media-images.spec.ts`, Vitest loader and image tests
- AC-5, AC-6, AC-14: Studio steps, schema and validation tests
- AC-7, AC-8, AC-10, AC-11, AC-12, AC-13, AC-21: player steps, `media-player.spec.ts`
- AC-9: captions steps, stub tests in `media-player.spec.ts`, `@live` guard in `media-player-live.spec.ts`
- AC-15, AC-16, AC-17: clip steps, `media-clip.spec.ts`
- AC-18: seed command step, `seed/seed.test.ts`
- AC-19: `media-a11y.spec.ts`
- AC-20: the vitals command step (`motion-vitals.spec.ts`)
