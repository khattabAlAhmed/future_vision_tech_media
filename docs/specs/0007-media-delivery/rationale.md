# 0007. Media delivery: decision record

## Context

`prd.md` makes media the proof of the studio. The home page leads with a real showreel, the work page is image and video led in the spirit of Pentagram, testimonials come on video, and the hero is a short silent clip that the 3D V later opens onto. The same document makes performance a hard condition: part of the Yemeni audience is on weak connections or paid data plans, uploads must get light versions on their own, images must be compressed and sized per screen, and full videos must adapt their quality to the connection. Mobile Core Web Vitals must stay "good", and WCAG 2.2 AA applies to every control.

Earlier decisions fix the edges. Spec 0001 kept YouTube with a custom player for full videos and a compressed self hosted file for the hero clip, chose `next/image` with `@sanity/image-url`, and recorded that the project stays on Vercel Hobby until launch, where image transformations stop hard at 5K a month. Spec 0002 already defines `accessibleImage` (with alt in both languages and a decorative flag) and `youtubeVideo` (URL and title), and uses them on services, sectors, work, testimonials and team members. Spec 0004 ships `MediaFrame`, a fixed ratio box that renders nothing when empty. Spec 0005 defines the three motion levels (`full`, `light`, `still`), picked in the browser before the first paint, and forbids any feature from detecting the device or connection on its own.

Pages are prebuilt with `cacheComponents` and the same for every visitor, so any light version has to be chosen in the browser, never by varying the HTML. Sanity stores files but does not transcode video. YouTube already adapts video quality to the connection, but its standard embed weighs about a megabyte of script, sets cookies, and shows YouTube's own look instead of the brand.

Without a decision, each page feature (service, work, case study, about, home, the 3D hero) would pick its own image sizes, embed YouTube its own way and play the hero clip for everyone, which risks the Vercel image limit, wastes data for the visitors the PRD worries about most, and gives the site several different players.

## Options considered

### Option 1: Sanity CDN loader, click to load YouTube with custom controls, level gated Sanity clip

`next/image` uses one custom `loaderFile` that builds `cdn.sanity.io` URLs (width, quality, `auto=format`, hotspot crop), with a blurred preview from Sanity's LQIP (low quality image placeholder) metadata. Full videos render a branded facade on the server, and pressing play loads the IFrame Player API from `youtube-nocookie.com` behind fully custom controls. The hero clip is a size checked MP4 (plus optional WebM) uploaded to Sanity that plays only at the `full` motion level, with the poster as everyone else's version.

**Pros**:
- Zero Vercel image transformations; Sanity already stores and caches every size.
- No YouTube cost or cookies until a visitor chooses to watch.
- Slow and weak visitors download no video, through the level every feature already reads.
- Every media type stays managed content in the Studio, with no new vendor.

**Cons**:
- Custom controls are a lot of client code to make accessible, and the captions toggle rests on undocumented API calls.
- The hero clip has no automatic smaller version; editors compress it before upload.

### Option 2: Vercel optimizer, lite YouTube embed, clip in `public/`

The default `next/image` path through `/_next/image`, a ready made lite YouTube facade with YouTube's own controls after the click, and the hero clip committed to the repo and served by Vercel.

**Pros**:
- The least code: framework defaults and a small facade.
- YouTube's controls bring captions, quality and keyboard support for free.

**Cons**:
- Every new size and format counts against Vercel's quota, which stops hard on Hobby before launch.
- The clip is no longer managed content; changing it needs a deploy.
- The player looks like YouTube, not the brand the PRD asks for.

### Option 3: Mux for all video, Sanity CDN for images

Images as in Option 1. Both full videos and the hero clip move to Mux through the Sanity Mux input, which transcodes adaptive HLS (streaming in many quality steps) and offers its own player.

**Pros**:
- True automatic light versions for every video, including the hero clip.
- One player with full control and supported captions, with no YouTube overlays.

**Cons**:
- A paid vendor past a small free tier, and video bandwidth billed per minute watched.
- An HLS script on Chromium adds weight to the hero, and it moves away from the YouTube decision in specs 0001 and the PRD.
- Videos lose YouTube's reach and channel presence.

### Option 4: Plain YouTube embed and plain `<img>`

Standard YouTube iframes in the page and hand written `<img srcset>` from Sanity URLs, with the hero clip as a Sanity file playing for everyone.

**Pros**:
- Nothing to build beyond markup.

**Cons**:
- About a megabyte of YouTube script and its cookies on every page with a video, hurting LCP and privacy.
- Rebuilds lazy loading, preload and `sizes` by hand on every page.
- Plays the clip on weak connections, against the PRD's performance rule.

## Rationale

Option 1 is the only one that meets every force at once. The prebuilt, same for everyone page model rules out varying images per visitor, so the light version for images is the right size by `sizes` plus a still image in place of video, and that is exactly what the motion level from spec 0005 already decides. Using Sanity's CDN through a loader removes the Vercel Hobby limit from the picture entirely, which matters because spec 0001 accepted staying on Hobby until launch. Loading YouTube only on play keeps its script and cookies off every page, which protects mobile LCP for Yemeni visitors and simplifies the consent work in feature 21. Keeping the clip in Sanity keeps the "everything is managed content" rule, and gating it on `full` means the visitors the PRD worries about download zero video bytes.

The recommended player was a branded facade that hands over to YouTube's own controls after the click: less code, supported captions, and YouTube's keyboard handling. You chose fully custom controls instead, for a player that stays on brand while it plays. That is a sound product call for a media studio, and this spec carries its cost honestly: the controls are the biggest client island so far, the captions toggle depends on IFrame API calls YouTube does not document, and YouTube's own overlays still appear on pause. The spec contains that risk by showing the captions button only once YouTube reports the captions module, a 3 s check after a press that hides the button and keeps a "Watch on YouTube" link when the calls fail, a Playwright test against real YouTube to catch breakage, and a stubbed API for every other test, so CI stays stable. You first chose captions off with no way to turn them on. That would have broken WCAG 1.2.2 for videos with speech, so you settled on a toggle that starts off.

Mux (Option 3) is the strongest alternative for the hero clip, since it gives true automatic light versions. It is held back because the clip is already invisible to slow and weak visitors under the level gate, so Mux would mainly improve quality on strong devices, at the cost of a new paid vendor and an HLS script on the hero. The Follow-up keeps it on the table if field data from feature 21 shows a need.

## Revision: AC-9 captions (2026-10-20)

The first AC-9 assumed captions load only when the visitor presses the button. Real YouTube behaves differently: for a video with captions it reports the captions module on its own, usually before any press, and may already show its default captions; for a video without captions it never reports the module. Under the old rule, every uncaptioned video logged an error and showed the YouTube fallback after a press, and a captioned video could show captions while the button said off. You chose to follow YouTube: the button appears only on the report, its starting state matches what YouTube shows (so a viewer's own YouTube captions setting is kept), and the 3 s check runs only after a press that loads the module again. The tradeoff you accepted is that a silent change on YouTube's side hides the button with no error. The `@live` test is the guard, so the seed showreel now has to be a captioned video.
