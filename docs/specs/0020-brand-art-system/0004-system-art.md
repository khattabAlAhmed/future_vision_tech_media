# 0020.4 System art

## Summary

This part covers the art around the edges: the pages and moments where a template would show a stock picture or nothing at all. That means 404 and error pages, empty results, the contact form's sending, sent and failed states, the loader, the assistant's face, the logo lockups and app icons, art share images, and the text selection colour. It also sets which plain library icons may stay.

## Requirements

- **AC-Y1**: 404 and error art. The not found page (`[edition]/not-found.tsx`) and a new error boundary (`src/app/(site)/[edition]/error.tsx`, a client component with the edition's dictionary text and a retry button) show a 640×480 scene: the V's four facets pulled apart and resting off their places (404), or one facet cracked along an edge angle (error). At `full` the facets drift slowly back towards the V and away again (a 6 s loop); at `light` they settle once; at `still` they rest apart. The page text stays the main content.
- **AC-Y2**: Empty states. The work filter with no results and any listing with nothing to show display a mark sized scene (160×120): an empty plate with a dashed outline in `--art-line`, plus the existing text and action. No animation beyond the entrance.
- **AC-Y3**: Form states, for the contact form (and later the assistant's project flow), mapped to what the form already has: `pending` from `useActionState` shows Sending (three facets filling in turn; a loop at `full`, a static third filled at `light` and `still`) beside the submit button; `status: "sent"` shows Sent (the V's facets close into the full logo, `role="img"`, `aria-label` from the dictionary, the existing success text beside it; it replaces `CheckCircleIcon`); `status: "failed"` shows Failed (one facet out of place in amber, with the existing error text). `idle` and `invalid` show no art; invalid fields keep their existing messages. The status text is still announced by the existing live region; the art adds nothing a screen reader needs.
- **AC-Y4**: Loader. A 48×48 mark: the four facets lighting in the logo's order. Used in the custom video player while it buffers (in place of its current waiting state) and by the assistant panel later; the site's `Suspense` fallbacks stay `null`. At `still` it shows the full V at 60% with the loading text.
- **AC-Y5**: The assistant's face, `AssistantFace` (`src/components/brand/states/assistant-face.tsx`), for feature 23. A 96×96 orb built from the eye's ring and pupil, with four states by a `state` prop (`idle`, `listening`, `thinking`, `speaking`):
  - `idle`: a slow ring breath;
  - `listening`: the ring widens;
  - `thinking`: three facets orbit;
  - `speaking`: the pupil pulses with a set rhythm, not real audio.
  At `light` and `still`, each state is a distinct static drawing. This feature ships the component and its design page entry only; feature 23 places it.
- **AC-Y6**: Logo lockups and app icons.
  - `LogoMark` gains `lockup` variants: `horizontal` (mark and short name form), `stacked` and `mark`, in Arabic and English with the brand's name forms (AGENTS.md: short form "فيوتشر فيجن | تقنية وإعلام / Future Vision | Tech & Media").
  - App icons through the Next.js file conventions (check the installed docs in `node_modules/next/dist/docs/` before building): `src/app/icon.svg` (the mark, with a `prefers-color-scheme` style); `src/app/icon.tsx` rendering PNGs with `ImageResponse` for the ids 192, 512 and `maskable` (512, the V inside the central 80% safe zone, on `#0E1F21`) through `generateImageMetadata`; `src/app/apple-icon.tsx` at 180.
  - A new `src/app/manifest.ts` lists the name forms, the theme colours and those icons. Today there is no manifest and no app icon.
  - `favicon.ico` (16, 32, 48) is remade once from the mark and committed; until then the current file stays.
- **AC-Y7**: Art share images. `/api/share/[kind]` (Node runtime, `ImageResponse` from `next/og`, 1200×630) takes `kind` in a fixed list (`default`: the V and the name; `built`: the blueprint V, amber; `seen`: the qamariya, coral) and the query `l=ar|en` for the language of the title text, plus `v`, a version constant `SHARE_ART_VERSION` in `src/lib/seo/share-art.ts`. Unknown `kind` or `l` returns 404. Fonts: IBM Plex Sans Arabic `.ttf` files (OFL licensed) committed under `src/assets/fonts/` (owner decision, 2026-12-22: the share images use the body font, not Alexandria) and read once with `fs` as `ArrayBuffer`s. Responses are `Cache-Control: public, max-age=31536000, immutable`; bumping the constant changes every URL. `pageMetadata()` gains an optional `shareKind` (`default` when left out); door pages pass `built` or `seen`. It uses the art image only when the page has no CMS share image (CMS first, spec 0006).
- **AC-Y8**: Selection. Text selection uses `--color-turquoise-400` at 35% on dark and teal 700 at 20% on light, set once in `globals.css` (`::selection`). The focus ring stays exactly as it is today (spec decision: a pseudo element facet cannot sit on inputs and images and would collide with existing pseudo elements).
- **AC-Y9**: The icon allowlist. Phosphor stays only for:
  - plain UI: `CaretDown`, `List`, `X`, `Check`, `WarningCircle`, `Sun`, `Moon`;
  - video controls other than play and pause: `SpeakerHigh`, `SpeakerSlash`, `CornersOut`, `CornersIn`, `ClosedCaptioning`;
  - third party marks that must not be redrawn: `WhatsappLogo`, `XLogo`, `LinkedinLogo`, `InstagramLogo`, `FacebookLogo`, `TiktokLogo`, `YoutubeLogo`, `BehanceLogo`.
  These are replaced:
  - `ChatCircleText` by the `chat` mark;
  - `FileText`, `Bank`, `CalendarCheck` and `GlobeHemisphereEast` by the Gulf topic marks (0001 AC-K4);
  - `CheckCircle` by the sent state (AC-Y3).
  A Vitest test scans `src` for Phosphor imports and fails on any name outside this list. This list replaces the one in spec 0019.3 AC-R4.

## Value sourcing

| Action | Value | Source |
|---|---|---|
| State art on the form | which state | `pending` from `useActionState` (sending), `state.status` `sent` or `failed`; `idle` and `invalid` show none |
| Assistant face | state | the `state` prop from feature 23 |
| Share image | which picture | `kind` route param from the fixed list; `l` from the page's edition locale; the title from the dictionary in that language; `v` from `SHARE_ART_VERSION` |
| Share image choice | CMS or art | `pageMetadata()`: CMS share image first, else `/api/share/<door or default>` |
| Lockup words | name forms | the brand name forms in the dictionaries |

## Rationale (short)

These are the places a visitor notices most when they go wrong, and where templates show their seams, so each gets art from the same kit. The allowlist is widened to what the site really uses: redrawing WhatsApp or YouTube marks would break their brand rules, and redrawing the volume and fullscreen controls adds risk for no brand gain. Share images are generated from code so every page has one on day one, while editors keep the final say through the CMS field.
