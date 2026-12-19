# 0020.3 The country map, one per edition

## Summary

Each visitor sees a map of their own country, so the site feels like it works with them where they are: Saudi Arabia with its main cities on the Saudi editions, Yemen with its main cities on the Yemeni editions. A visitor can pick a city to see its name and local time, beside a short note the owner writes in the dashboard. The map is drawn from public domain map data in the brand's dot style, and a new country is one new data file. It never shows an office or a client, because none of those is implied.

## Requirements

- **AC-M1**: The registry. `src/lib/maps/` holds one file per country under `countries/` (`sa.ts`, `ye.ts`) and an `index.ts` that exports `countryMaps` (keyed by ISO country code) and `countryForMarket(market)` (`sa` → `SA`, `ye` → `YE`). Each entry is a plain typed object:
  - `code`: the ISO 3166 alpha 2 code.
  - `name`: `{ ar, en }`.
  - `outline`: a list of rings, each a list of `[lon, lat]` points (several rings for islands: Yemen includes Socotra).
  - `cities`: a list of `{ id, name: { ar, en }, lon, lat, main, label: "east" | "west", timeZone }`, exactly one with `main: true` (the capital).
  - `viewBox` padding, optional.
  No other module holds country data. Pure functions only; no server or browser imports, so the Studio can read city ids (AC-M6).
- **AC-M2**: The data.
  - Saudi Arabia: Riyadh (main), Jeddah, Makkah, Madinah, Dammam, Tabuk, Abha, Hail; `timeZone` `Asia/Riyadh`.
  - Yemen: Sana'a (main), Aden, Taiz, Hodeidah, Mukalla, Ibb, Marib, Sayun; `timeZone` `Asia/Aden`.
  - Outlines come from Natural Earth admin 0 countries at 1:10m (public domain). The developer downloads its GeoJSON once into `scripts/maps/source/` (git ignored), and `scripts/maps/simplify.ts` (a Ramer Douglas Peucker simplifier, a pure function with its own test) writes each country to at most 400 points, rounded to 3 decimals, into `src/lib/maps/countries/`. Those output files are committed with a header comment naming the source, the date and the tolerance. The build never downloads anything.
  - Boundaries are Natural Earth's default lines as they are. Only the country's own outline is drawn: no neighbouring country, no border labels, no disputed area named.
  - City positions are the city centres to 2 decimals, and Arabic names use their common Arabic spelling (الرياض، جدة، مكة المكرمة، المدينة المنورة، الدمام، تبوك، أبها، حائل؛ صنعاء، عدن، تعز، الحديدة، المكلا، إب، مأرب، سيئون).
- **AC-M3**: Drawing. `CountryMap` (`src/components/maps/country-map.tsx`, server) projects the outline with an equirectangular projection scaled by the cosine of the country's middle latitude, fits it inside a 960×720 box keeping its shape (Saudi Arabia comes out about 864×720, Yemen with Socotra about 960×600), uses that fitted size as its `viewBox`, and draws:
  - the land as a dot field (one SVG `<pattern>` of 6 unit dots, clipped by the outline path), in `--art-line` at 55%;
  - the coast as a 2px line;
  - each city as a facet pin (a small triangle at the V's angles) with its name beside it on its `label` side; below a 640px container width only the main city and the pressed city carry a name on the map (the full list is beside it);
  - the main city larger, with the eye's ring around it.
  Rendering is always `drawn` (the map sits only on shared pages). The map never mirrors in RTL: its SVG has `dir="ltr"`, so geography keeps a fixed east and west and each label's anchor comes from its `label` side; only the labels' text follows the language.
- **AC-M4**: Interaction. Beside the map, the cities are a real list of `<button aria-pressed>` items in the edition's language, the main city pressed first. Pressing a city (by pointer, keyboard or touch):
  - moves the highlight ring to its pin;
  - updates a readout (`aria-live="polite"`) with the city name, its local time (`Intl.DateTimeFormat` with `ar-u-nu-latn` or `en`, `HH:mm`, the city's `timeZone`, computed after mount and refreshed every 60 s, so the cached server HTML never holds a time) and the map intro from the CMS (AC-M6).
  Hovering or focusing a list item at `full` previews its pin. Pins themselves are `aria-hidden`; at `full` with a fine pointer, clicking a pin presses its list button (a convenience, never the only way). Without JavaScript, the list and the main city's readout without the time are in the HTML.
- **AC-M5**: Motion. At `full`: on entrance the dots fade in by distance from the main city (at most 1600 ms), then the main city's ring pulses every 3 s. At `light`: the fade runs once (at most 1200 ms), no pulse. At `still` and reduced motion: the finished map, no animation.
- **AC-M6**: Content and placement.
  - `siteSettings.countryMap`: `show` (default true), `heading`, `intro` (both languages), with `sa.countryMapHeading` and `sa.countryMapIntro` overriding on `/sa` and `/sa-en` (index data model).
  - `siteSettings.studioCity`: a string whose options are the Yemen registry city ids; when set, the Yemen map adds a label "our studio" / "الاستوديو" from the dictionary beside that city. Empty: no studio label. The Saudi map never carries a studio label (AGENTS.md: no hint at a Saudi office).
  - The map section shows on the home page and the contact page, following the edition's market, and on the Gulf clients page always with Saudi Arabia. It is hidden when `show` is false or when the market has no registry entry.
- **AC-M7**: Honesty and wording. No pin, label or text says office, branch, base or client. The intro is CMS copy, and its seed text in both languages talks about meeting on the visitor's local time, by video and WhatsApp (the channels in site settings), never about a presence in the city. The map's `aria-label` is "Map of <country> and its main cities" from the dictionary.
- **AC-M8**: Adding a country. Adding `countries/<code>.ts` and one line in `index.ts` is enough for it to render on the design page; showing it on a page needs a market that maps to it (a new market is its own feature). The design page shows every registered country (AC-9). A Vitest test checks every entry: a valid code, exactly one main city, every city inside the outline's bounding box, a valid IANA time zone, both names filled, and the board within budget (16 KB).

## Value sourcing

| Action | Value | Source |
|---|---|---|
| Which country | registry entry | edition `market` through `countryForMarket()`; the Gulf clients page passes `SA` |
| Outline and cities | geometry and names | `src/lib/maps/countries/<code>.ts` |
| Heading and intro | copy | `siteSettings.countryMap`, overridden by `siteSettings.sa.*` on Saudi editions |
| Studio label | city id | `siteSettings.studioCity` (Yemen only) |
| Local time | time text | the browser clock, the city's `timeZone`, the edition locale |
| Labels and `aria-label` | words | `dictionary.art.map.*` |

## Rationale (short)

Geography is code data, not content: editors should never redraw a coast, and the registry is typed and tested. Copy that carries a claim (the intro) stays in the CMS, so the owner controls what is said. The city list is the real control and the pins are decoration, which keeps the map accessible without a focus trap of 8 tiny targets. A pattern clip gives thousands of dots at the cost of one path, which keeps the map inside its budget. The studio label is opt in because the owner has not said which city to show.
