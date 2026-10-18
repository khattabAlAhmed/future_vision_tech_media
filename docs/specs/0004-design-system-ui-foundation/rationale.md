# 0004. Design system and UI foundation: rationale

The decision record behind [index.md](index.md). `/develop` builds from `index.md`; this file explains why.

## Context

Every page from feature 9 onward needs the same visual language, and none of it exists yet. The scaffold has two colors in `globals.css`, a `system-ui` font and unstyled pages. `prd.md` gives the raw material: deep teal `#1F5C5A`, turquoise `#5EC6D0`, an accent that is amber `#F2A541` or coral `#FF7A59` ("settled by trial"), a dark `#0E1F21` and a light `#F5F3EF` background, a luxurious, bold and technical feel, four reference sites, and geometric details taken from the V facets of the logo. It gives no typefaces, no scale, no spacing and no components. Without a decision, each page feature would invent its own, and the site would drift within a few slices.

The forces are unusual for a design system. The site is bilingual with full RTL Arabic and LTR English from one codebase (spec 0003), and Arabic type needs its own rules: letters join, so tracking breaks words; Arabic glyphs sit taller and need more line height; and a Latin first font stack makes Arabic text fall back to a system face. Part of the Yemeni audience is on weak connections and cheap phones, so every font file and every kilobyte of client JavaScript counts against the "good" mobile Core Web Vitals rule. The site must meet WCAG 2.2 AA, including keyboard use, visible focus and contrast. Measured against the brand colors, turquoise, amber and coral are all under 3:1 on the light background (1.81, 1.85 and 2.32), and teal is 2.21 on the dark one, so the palette can't be used freely on both backgrounds.

The honesty rules in `prd.md` reach the component level: no fake logos, no empty pages, no links to `#`, and no numbers that differ between pages. Components that render a grey box when an image is missing, or a proof line with one number blank, would break those rules on every page that uses them. Shared numbers are stored once in site settings (spec 0002), and a result metric such as `+40%` is one string shared by both languages, which ties the digit decision to the content model.

No design tool file exists. The owner chose to build from `prd.md` plus a set of installed UI direction skills, and to keep `design.md` as the written source of truth. Motion (feature 6), media delivery (feature 8) and the 3D hero (feature 17) come later, and this foundation must not block them or pre empt their decisions.

## Options considered

### Option 1: Own components on Tailwind v4 tokens, with React Aria Components for the interactive parts

Brand tokens in Tailwind v4's `@theme` (CSS variables), remapped per tone by data attributes. Static components (layout, type, buttons, links, cards, media frames, stats, and disclosures on native `<details>`) are small server components the team owns. Interactive components (form fields, dialogs, menus) wrap React Aria Components, Adobe's unstyled library that handles focus, keyboard, ARIA and locale aware direction, styled with the same tokens.

**Pros**:

- Static parts ship zero client JavaScript; the heavy library loads only in islands that need it.
- React Aria has the strongest built in RTL and locale handling of the unstyled libraries (direction aware arrow keys and overlay placement from one `I18nProvider`), plus complete form field semantics.
- Full control of the look, which a luxurious, non template brand needs.

**Cons**:

- More to build and maintain than adopting a ready set.
- React Aria's styling model (render props, `data-*` state attributes) takes learning, and the library is large per island.

### Option 2: shadcn/ui on Radix primitives

Copy shadcn/ui's generated components into the repo and restyle them with the brand tokens.

**Pros**:

- Fastest start; a large community and many examples.
- The code is owned (copied, not a dependency), so it can be changed freely.

**Cons**:

- Its default look is the most recognized "template" look on the web, the opposite of what the brand asks for; restyling every piece costs most of the time it saves.
- Radix handles direction through a separate provider and is weaker on form fields; the generated code uses physical classes in places, which the RTL lint rule would reject until rewritten.

### Option 3: Native HTML only, no component library

Plain server components using `<dialog>`, `<details>`, the `popover` attribute and native inputs, with small hand written scripts for focus handling.

**Pros**:

- The smallest possible JavaScript and no dependency.
- `<details>` keeps content in the HTML for free.

**Cons**:

- Focus trapping, menu keyboard rules, select popovers and RTL arrow key behavior must be hand built and tested; this is where accessibility bugs hide.
- Native selects and checkboxes are hard to style to a premium look in every browser.

### Option 4: A styled UI kit (for example Mantine or Chakra)

Adopt a full styled kit with theming and its own RTL support.

**Pros**:

- Everything included: components, theming, RTL switch, form helpers.

**Cons**:

- Heavy client JavaScript on every page, even static ones, against the weak connection rule.
- A second styling system next to Tailwind, and a look that is hard to make feel unique.

## Rationale

Option 1 fits the two forces that matter most here: weak connections and a brand that must not look like a template. Most of the site is static text, images and links, and Option 1 renders all of that as server components with no client JavaScript, which Options 2 and 4 cannot match. Where behavior is hard to get right (focus traps, menus, selects, form errors) and where RTL changes the behavior itself (arrow key direction, which side a sheet opens from), React Aria Components carries that work, and its `I18nProvider` takes the same locale string the dictionaries use (`ar-u-nu-latn`), so direction and Latin digits come from one value. Option 3 would save the dependency but moves the riskiest accessibility work onto a small team, and WCAG 2.2 AA is a hard rule here.

A cross check on a second model (2026-10-18) moved Disclosure from React Aria to native `<details name>`: the browser already gives the keyboard behavior, the announced state, find in page and exclusive groups, and the answers then stay in the server HTML with no client island, which the FAQ and the no JavaScript rule both need. The same pass replaced a plain `clip-path` on elements with stacked clipped layers, because a clipped element loses its border on the cut and its focus ring, and forced colors mode drops the background layers entirely (hence the square border fallback).

Tokens as CSS variables remapped by `data-tone` and `data-door` (rather than Tailwind's `dark:` variant) follow from the dark first decision: a light reading band inside a dark page is a region, not a theme, and components should not carry two sets of color classes. Hex primitives and a hand checked shade list keep the contrast test simple; the measured ratios above are why accent and turquoise are banned as text on light, why a light tone primary button gets an ink border, and why teal is a light tone color only.

The type choices balance presence against weight. Alexandria (one variable family covering Arabic and Latin) gives bold geometric headlines in both scripts from one file per subset; IBM Plex Sans Arabic and IBM Plex Sans are a family designed to match across scripts, very readable at body sizes, with a technical tone. Two weights per text face (400 and 600), `preload: false` on each language's secondary face, and the subset rules keep the first view at or under five font files (AC-16). Latin digits follow from the shared metric strings in spec 0002 and from current Gulf brand usage, and avoid a conversion step that could make numbers differ between pages.

### Evidence: measured contrast of the brand colors

WCAG contrast ratio of each `prd.md` color on the two backgrounds (computed 2026-10-18):

| Color | On dark `#0E1F21` | On light `#F5F3EF` |
|---|---|---|
| Deep teal `#1F5C5A` | 2.21 | 6.92 |
| Turquoise `#5EC6D0` | 8.46 | 1.81 |
| Amber `#F2A541` | 8.28 | 1.85 |
| Coral `#FF7A59` | 6.61 | 2.32 |
| Dark `#0E1F21` | | 15.32 |
| Light `#F5F3EF` | 15.32 | |

Dark text on amber is 8.28, and on coral 6.61, so both work as filled buttons with dark labels. The derived shades in `index.md` (muted text, borders, danger) were chosen to clear 4.5:1 for text and 3:1 for control borders on both surfaces and both raised surfaces.
