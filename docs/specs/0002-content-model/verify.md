# Verify: Content model · spec 0002 · updated 2026-10-17
_Steps derived from spec 0002 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

Run against the `development` dataset after `npm run seed`. Seed data: 2 services (`built` all, `seen` sa), 1 hidden sector, 1 client (logo present, not approved), 1 sa case study linked to both services, the sector and the client, 1 sa testimonial said in Arabic, 1 team member, 2 FAQ (second hidden, market `ye`).

## UI / manual
- [x] Open `/studio` → the list shows Site settings, a divider, Services, Sectors, Work, Testimonials, Team, FAQ (drag lists), then Clients sorted by English name → AC-1
- [x] Open Site settings → it opens as one document; there is no create or duplicate action for it anywhere → AC-1
- [x] In a service draft, empty the English summary → the draft saves, Publish is blocked with "English is required." → AC-2
- [x] In a service, fill only the Arabic SEO title → Publish is blocked with a message asking for both languages or neither → AC-2
- [x] Create a new service → market is `All`, Visible is off, Show on home is off; drag it in the Services list and the order sticks → AC-3
- [x] Type a slug with a capital letter or a double hyphen → Publish is blocked; "Generate" builds the slug from the English title; a duplicate slug within services is refused → AC-10
- [x] Try to delete `[Test] Sample Company` (client) or `[Test] Web development` (service) → the Studio refuses and lists the work and FAQ that link to it → AC-11
- [x] In rich text, add a link to `#` or `/about` → refused; `https://`, `mailto:` and `tel:` links are accepted → AC-11
- [x] Enter `0771234567` or `+967 77 123` as a phone → refused; `+967771234567` is accepted → AC-11
- [x] In a case study, remove all services or all metrics → Publish is blocked; the challenge, what we did and result sections are required in both languages → AC-12, AC-13
- [x] A testimonial with no client or no original language cannot be published → AC-14
- [x] Upload an image without alt text → Publish blocked; tick Decorative → the alt field hides and Publish works; a team photo marked decorative is refused; the client logo has no alt field → AC-16
- [x] Visit `/ar` and `/en` (JavaScript off works too) → short brand name, headline and the proof line `المشاريع: +12 · سنوات الخبرة: 5 · العملاء: 9` / `12+ projects · 5 years · 9 clients` → AC-8
- [x] With draft mode on, change `stats.projects` in the development Studio → the scaffold page updates; on `production`, publish a new number → the page updates without a redeploy through `/api/revalidate` → AC-7, AC-8

## Commands
- [x] `servicesListQuery` with `{locale:"en", market:"ye", includeHidden:false, side:null}` → only `[Test] Web development` (the sa video service is excluded) → AC-4
- [x] `servicesListQuery` with `{locale:"ar", market:"sa", ...}` → video production first (sa), then web development, even though its drag rank is later → AC-4
- [x] `servicesListQuery` with `side:"built"` → only the built service → AC-4
- [x] `workListQuery` with `market:"ye"` → the sa case study is still returned (work exception) → AC-4
- [x] `workListQuery` with `includeHidden:false` → `sectors` is `[]` (hidden sector dropped); with `includeHidden:true` → the sector is returned → AC-4, AC-5
- [x] `workListQuery` → `sides` is `["built","seen"]`; hide the video service and query again → `["built"]` → AC-12
- [x] `testimonialsListQuery` on `ye` → empty; on `sa` with `locale:"en"` → `isTranslated: true`; with `locale:"ar"` → `isTranslated: false` → AC-4, AC-14
- [x] Any client projection → `logo: null` while `logoApproved` is off; turn it on → the logo asset is returned, `logoAlt` is the client name → AC-15, AC-16
- [x] `servicesListQuery` for the video service (no cover image, no SEO) → `seo.title` = title, `seo.description` = summary, `seo.image` = site default share image → AC-6
- [x] `siteSettingsQuery` with `market:"sa"` → headline is the Saudi override, phone is `+966500000000`, WhatsApp falls back to the default; with `market:"ye"` → the defaults → AC-9
- [x] `siteSettingsQuery` returns `stats`; search the source for the seed numbers → no file outside `seed/` stores them; no schema type other than site settings has a stats field → AC-7
- [x] `npm run seed` twice → `Imported 10 documents to dataset "development"` both times; `npm run seed -- --dataset production` → "Flag --dataset can only be specified once"; `npm run seed -- production` → still imports into `development` → AC-18
- [x] `npx sanity documents validate --dataset development --yes` → 10 valid, 0 errors → AC-2, AC-18
- [x] `npm run typegen`, `npm run typecheck`, `npm run lint` → all pass → AC-19
- [x] `grep -rniE 'name: "[a-z]*(price|cost|fee)' src/sanity/schemaTypes` → no match → AC-17
- [x] In `src/sanity/types.ts`, `SiteSettingsQueryResult.headline` is `string | null` and `WorkListQueryResult` text fields are plain strings, never arrays → AC-20
- [x] Add `title[$locale]` or `select($locale == "en" => title.en, title.ar)` inside a template in `src/sanity/lib/queries.ts` → `npm run lint` fails; the same text in a comment passes → AC-20

## Value sourcing
- [x] Page language: `/ar` and `/en` render the matching text; an unknown segment like `/fr` gives the not found page, never English
- [ ] Market: every page passes `ye` until feature 4; running list queries with `sa` changes order and filtering as above
- [ ] Include hidden: in draft mode (Presentation) the hidden FAQ and sector appear; on the public site they never do
- [x] Side filter: `$side` null returns both sides
- [x] Client logo alt: switch the page language → `logoAlt` follows the language
- [ ] Sector share image: a sector with no SEO image uses `sector.image`, then the site default
- [x] Saudi overrides: empty `sa.headline` → the default headline shows on `sa`
- [x] Proof line: change `stats.clients` → the number changes on both `/ar` and `/en`, identical in both
- [x] Tech or media: derived only from visible linked services; nothing stored on work
- [x] `isTranslated`: flips with the page language
- [ ] SEO: each fallback step (item SEO → item content → site default) checked by clearing one level at a time
- [x] Order: drag order in the Studio matches list query order on `ye`
- [x] Seed target: the npm script text contains the literal `development` and no variable

## Acceptance-criteria coverage
- AC-1 Studio list and singleton steps · AC-2 publish blocking steps and validate · AC-3 new service defaults and drag · AC-4 services, work and testimonial query steps · AC-5 includeHidden step · AC-6 SEO fallback step · AC-7 stats query and source search · AC-8 scaffold page and refresh · AC-9 Saudi override step · AC-10 slug step · AC-11 delete, link and phone steps · AC-12 sides step · AC-13 case study sections step · AC-14 testimonial steps · AC-15 logo step · AC-16 alt text steps · AC-17 price grep · AC-18 seed steps · AC-19 typegen, typecheck, lint · AC-20 types and lint guard steps
