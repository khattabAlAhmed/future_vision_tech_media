# Image prompts: the Built and Seen worlds

For feature 34 (Built and Seen worlds). Generate each concept in ChatGPT, then share the results so the design conversation (`/architect Built and Seen worlds`) can continue from the one you like. If none of them land, the fallback is a Claude Design pass.

## What to attach to every prompt

Attach these three files from `docs/design/brand/`:

1. `logo.png`: the real logo (the V's four facets and the eye). The prompts say to use it exactly as given.
2. `brand-colors.png`: the color tokens, dark and light.
3. `brand-type.png`: the three typefaces and the type scale, in Arabic and English.

Optional, for the Seen prompts only: one or two real stills from your own video work (a frame from a film, a shoot or a motion piece). With real stills, the mockup shows your work instead of stock looking footage.

## Tips

- Make each image **portrait (1024 × 1536)**, so one image shows a whole page from top to bottom.
- Generate the **English** version first. Image models still garble Arabic letters. Once a concept is chosen, the real Arabic layout gets designed in code.
- If a result is close but not right, reply in the same chat with one change at a time ("make the grid lines fainter", "bigger headline").
- Ignore any text the model invents beyond the copy given here. Only the direction matters.

## Shared brief (already inside each prompt below)

Future Vision is a tech and media studio for companies in Yemen and the Gulf. The site has two doors: **Built** (tech: websites, apps, online stores, AI agents, custom systems) and **Seen** (media: brand identity, video, motion, social media, ads). The brand is luxurious, bold and technical. Dark first (`#0E1F21`), deep teal `#1F5C5A`, turquoise `#5EC6D0` for Built, amber `#F2A541` for Seen, paper `#F5F3EF` for light sections. Square corners, no drop shadows. Display type is Alexandria (bold geometric), body is IBM Plex Sans, and Built adds IBM Plex Mono.

---

## Built A: Live schematic

```text
Design a full-page website mockup (desktop, 1440px wide, shown top to bottom in one tall portrait image) for the "Built" page of Future Vision, a premium tech and media studio. This page presents the TECH services. Use the attached logo exactly as given (do not redraw it), and the attached color and type sheets.

Concept: "Live schematic". The page reads like a working engineering drawing that is alive. A very faint measured grid covers the dark background (#0E1F21). Thin dimension lines with small tick marks measure headlines and images. Labels and numbers are set in a monospace face (IBM Plex Mono) in turquoise (#5EC6D0), like annotations on a technical drawing. Headlines are huge and bold in a geometric sans (Alexandria), off-white (#F5F3EF). Accents are deep teal (#1F5C5A). Corners are square, no shadows, no gradients except a subtle teal glow.

Sections, in order:
1. Header: the attached logo at the top left with "Future Vision | Tech & Media", nav "Built · Seen · Work", and an amber (#F2A541) "Request a quote" button on the right.
2. Hero: the word "Built" at a giant size, measured by a dimension line with "01 / TECH" in mono. Beside it, one line: "Websites, apps, online stores, AI agents and custom systems, built to work from the first day and to keep working." In the background, the V shape of the logo drawn as a thin turquoise wireframe outline with construction lines, as if it is being drafted.
3. "The system": the five services drawn as a system map, nodes connected by angled facet lines (30 and 45 degree angles only): Web development, Mobile apps, Online stores, AI agents, Custom systems. Each node has a mono index (S-01 to S-05) and a one line spec.
4. "How we build": four numbered steps in a strict row (Discover, Design, Build, Run), each with a mono timestamp and a thin progress rule.
5. Selected work: two large project images framed with corner crop marks and a mono caption line (client · year · stack), like plates in a technical manual.
6. A closing band: "Have something to build?" with the amber "Request a quote" button.
7. Footer in dark tone with "Built to work." in turquoise and "Made to be seen." in amber.

Style: precise, calm, expensive, engineered, like a high-end architecture studio's drawings crossed with a product spec sheet. Awwwards-level art direction. Avoid: purple gradients, glassmorphism, rounded cards, stock 3D blobs, generic outline icons, code-editor screenshots, fake client logos, any prices.
```

## Built B: Exploded stack

```text
Design a full-page website mockup (desktop, 1440px wide, shown top to bottom in one tall portrait image) for the "Built" page of Future Vision, a premium tech and media studio. This page presents the TECH services. Use the attached logo exactly as given (do not redraw it), and the attached color and type sheets.

Concept: "Exploded stack". Every service is a layer of one product, shown as an exploded engineering diagram: thin translucent rectangular planes floating one above another in a slight isometric 3D view on a dark background (#0E1F21), connected by fine vertical guide lines with small numbered callouts. The planes are drawn with turquoise (#5EC6D0) edges and deep teal (#1F5C5A) faces, and each plane carries a tiny glimpse of its content (a website layout, an app screen, a store product grid, an AI chat, a dashboard). Callout labels use a monospace face (IBM Plex Mono). Headlines are huge and bold in a geometric sans (Alexandria), off-white (#F5F3EF). Square corners, no drop shadows.

Sections, in order:
1. Header: the attached logo at the top left with "Future Vision | Tech & Media", nav "Built · Seen · Work", and an amber (#F2A541) "Request a quote" button.
2. Hero: the word "Built" at a giant size on the left; on the right, the exploded stack of five layers, labelled in mono: 01 Web, 02 Mobile, 03 Commerce, 04 AI agents, 05 Custom systems. One line under the headline: "Websites, apps, online stores, AI agents and custom systems, built to work from the first day and to keep working."
3. Each service as a full-width row: the layer's plane on one side, a large title, a short spec list in mono, and a small "See the service" link with an arrow.
4. "How we build": the same stack collapsing into one solid block, with four steps (Discover, Design, Build, Run) along its edge.
5. Selected work: two large project images, each with a mono caption (client · year · stack).
6. A closing band: "Have something to build?" with the amber "Request a quote" button.
7. Footer in dark tone with "Built to work." in turquoise and "Made to be seen." in amber.

Style: engineered, premium, a little dramatic, like a hardware product launch page. Awwwards-level art direction. Avoid: purple gradients, glassmorphism, rounded cards, generic outline icons, code-editor screenshots, fake client logos, any prices.
```

## Seen A: Screening room with the iris

```text
Design a full-page website mockup (desktop, 1440px wide, shown top to bottom in one tall portrait image) for the "Seen" page of Future Vision, a premium tech and media studio. This page presents the MEDIA services. Use the attached logo exactly as given (do not redraw it), and the attached color and type sheets. If stills from our own work are attached, use them as the film frames.

Concept: "Screening room". The page is a private cinema. Near-black background (#0E1F21) with a very light film grain. Media sits in full-bleed cinematic stages with black letterbox bars at the top and bottom of each frame. The logo's eye (the turquoise ring and the dark pupil) becomes an iris, an aperture that opens to reveal the films. Warm amber (#F2A541) is the accent: thin rules, chapter numbers, the play button. Headlines are huge and bold in a geometric sans (Alexandria), off-white (#F5F3EF), set like film titles with generous spacing. Square corners, no drop shadows.

Sections, in order:
1. Header: the attached logo at the top left with "Future Vision | Tech & Media", nav "Built · Seen · Work", and an amber "Request a quote" button.
2. Hero: a full-bleed cinematic frame (a moody, beautifully lit film still) seen through a large circular iris that is half open, with the word "Seen" at a giant size over it, and one line: "Brand identity, video, motion, social media and ads, made to be seen by the people who matter to you." A small round amber play button with "Play showreel".
3. "Chapters": the five services as film chapters in a horizontal reel of wide frames that runs off the right edge of the page: Chapter 01 Brand identity, 02 Video production, 03 Motion graphics, 04 Social media, 05 Ad campaigns. Each frame has a still, a chapter number in amber and a title like a title card.
4. Selected films: one very large letterboxed frame with a credits-style caption beneath (client · year · format · runtime), then two smaller frames side by side.
5. "How we make it": four steps shown like a film's credits (Story, Shoot, Edit, Release), centered and calm.
6. A closing band: "Have something to be seen?" with the amber "Request a quote" button.
7. Footer in dark tone with "Built to work." in turquoise and "Made to be seen." in amber.

Style: cinematic, warm, intimate, expensive, like a film festival or a top production house site. Awwwards-level art direction. Avoid: purple gradients, glassmorphism, rounded cards, generic outline icons, stock smiling business people, fake client logos, any prices.
```

## Seen B: Gallery exhibition

```text
Design a full-page website mockup (desktop, 1440px wide, shown top to bottom in one tall portrait image) for the "Seen" page of Future Vision, a premium tech and media studio. This page presents the MEDIA services. Use the attached logo exactly as given (do not redraw it), and the attached color and type sheets. If stills from our own work are attached, use them as the exhibited pieces.

Concept: "Gallery exhibition". The page is a calm contemporary gallery. The hero is dark (#0E1F21), then the page opens into a warm paper-white gallery wall (#F5F3EF) where the work hangs: large framed pieces (posters, brand identity boards, film stills, social media grids) with generous space around them, each with a small museum-style placard beside it (title, client, year, medium) in a clean sans (IBM Plex Sans). Amber (#F2A541) appears only as small markers, like the dots galleries use. Headlines are huge and bold in a geometric sans (Alexandria), ink (#0E1F21) on the light wall. Square corners, no drop shadows, soft gallery lighting on the pieces.

Sections, in order:
1. Header: the attached logo at the top left with "Future Vision | Tech & Media", nav "Built · Seen · Work", and an amber "Request a quote" button.
2. Hero (dark): the word "Seen" at a giant size, one line: "Brand identity, video, motion, social media and ads, made to be seen by the people who matter to you.", and one spotlit framed piece.
3. "Rooms": the five services as gallery rooms, each with a room number and title on the wall: Room 01 Brand identity, 02 Video production, 03 Motion graphics, 04 Social media, 05 Ad campaigns, with two or three framed pieces per room and placards.
4. Selected work: one very large framed piece with a placard, and a small "View the case" link.
5. "How we make it": four steps written on the wall like an exhibition text (Story, Shoot, Edit, Release).
6. A closing band (dark): "Have something to be seen?" with the amber "Request a quote" button.
7. Footer in dark tone with "Built to work." in turquoise and "Made to be seen." in amber.

Style: quiet, curated, premium, like a contemporary art museum's website. Awwwards-level art direction. Avoid: purple gradients, glassmorphism, rounded cards, generic outline icons, stock smiling business people, fake client logos, any prices.
```

---

## When you have the images

Share the images you like (or say "use Claude Design"), and the design conversation picks up from there. Decided so far in this conversation:

- The worlds cover the overview pages (`/built`, `/seen`), the service pages (each by its side) and the home door panels. The rest of the home page stays shared.
- A full split: each door gets its own page layouts.
- Built adds IBM Plex Mono. Seen keeps Alexandria.
- Each door has its own crossing: V facets assemble into Built, and the eye's iris opens into Seen (full level only, crossfade at light, nothing at still).
- Two motion token sets: Built is quick and precise, Seen is slow and cinematic.
