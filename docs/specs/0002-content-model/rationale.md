# 0002. Content model: rationale

The decision record behind [index.md](index.md). `/develop` builds from `index.md` and skips this file.

## Context

Every page on the site reads managed content, and the product plan (`prd.md`) makes the content rules strict: everything is editable without code, every item exists in Arabic and English, every item carries a market (Yemen, Saudi Arabia, or all), editors control show or hide, order, and what appears on the home page, and the shared numbers (projects, years, clients) are entered once and must match on every page and in both languages. The honesty rules add more: no fake client logos, no testimonials that differ between languages, no prices anywhere, no empty pages, no untranslated text.

The stack is fixed by spec 0001: Sanity (Free plan, public `production` and `development` datasets) with the Studio embedded at `/studio`, pages cached by Sanity `_type` tags and refreshed by a signed publish webhook, TypeGen for query types, and no write token in the app. AI agents draft content through the hosted Sanity MCP server and a human publishes, but the Free plan has no role that can draft without publishing.

The editors are a small, mostly non technical team working in Arabic first. The site has two fixed languages for the foreseeable future and two markets, with a third Gulf market possible later. Content volume is small (tens of services and case studies, not thousands), so the risk is not scale but drift: the same fact typed twice, a translation forgotten, a market rule applied differently on two pages.

If this is not decided now, each page feature would invent its own field shapes and filters. The result would be exactly the problems the old site had: numbers that disagree, missing translations, and logos or testimonials that cannot be trusted.

## Options considered

### Option 1: One document per item with paired `{ar, en}` fields

Each content item is a single document. Visible text fields are objects with an `ar` and an `en` subfield. Shared fields (images, market, order, links) exist once per item. Pages pick the language in GROQ with `select($locale == "ar" => field.ar, field.en)`.

**Pros**:
- Shared facts (images, metrics, market, order, client) exist once, so they cannot differ between languages.
- "Both languages required" is a simple per field validation that blocks publishing.
- Editors see both languages side by side in one form.
- TypeGen output is plain and precise (`{ ar?: string; en?: string }`), and the `select` language pick is typed as `string | null`.

**Cons**:
- A third language means migrating every paired field.
- Languages cannot be published separately.
- Diverges from the Sanity skill's default for field level localization, which is built for many languages.
- The short pick `field[$locale]` returns the right value but TypeGen types it as an array, so every pick is spelled as a longer `select(...)`.

### Option 2: One document per item with the internationalized array plugin

The same one document idea, but each text field is an array of `{ _key: 'ar' | 'en', value }` entries managed by `sanity-plugin-internationalized-array`, the field level method the Sanity skill recommends.

**Pros**:
- Adding a language is configuration, not a migration.
- Works with Sanity's AI translation tooling out of the box.
- Same single source for shared fields as Option 1.

**Cons**:
- Requiring both languages needs custom validation on every field.
- Queries are wordier (`title[_key == $locale][0].value`) and types are looser.
- One more plugin to keep compatible across Sanity upgrades.

### Option 3: One document per language

`@sanity/document-internationalization` creates a separate Arabic and English document for each item, linked as translations.

**Pros**:
- Each language can be written, reviewed and published on its own.
- Each document is simple, with plain string fields.
- Fits long form content like articles, where the two versions may differ in structure.

**Cons**:
- Shared fields (images, market, order, metrics, links) are duplicated per language and drift, which breaks the rule that numbers and testimonials never differ between languages.
- Ordering and "show on home" must be kept in sync across two documents.
- Twice the documents for editors to manage, and a missing translation is a missing document rather than a blocked publish.

## Rationale

The forces that decide this are the honesty rules and the size of the team, not flexibility. The plan's hardest requirements are about sameness: the same numbers, the same testimonial, the same order and market in both languages, and no untranslated text. Option 1 makes sameness structural: everything that is not text exists once, and a missing language is a validation error that blocks publishing. Option 3 does the opposite, duplicating shared facts per language, which is the drift that hurt the old site. It would fit articles better, and feature 29 may revisit it for posts only.

Between the two single document options, the deciding factor is that the languages are fixed at two. The internationalized array plugin's advantage is adding languages without a migration, which this site does not need, while its costs (custom validation on every field, wordier queries, looser types, one more plugin) apply every day. Paired fields keep validation and types simple for a small team. If a third language ever arrives, the migration is mechanical and Sanity's migration tooling handles it.

The surrounding picks follow the same logic. A single market value matches the plan exactly and keeps queries simple. A `visible` switch that defaults off gives editors a safe "ready but parked" state and adds a guard when agents draft content. One way references (work points to services, sectors and client) with strong references and read time derivation (tech or media from services) remove every stored value that could go stale. Shared GROQ fragments put the language, market and visibility rules in one place, so later page features cannot apply them differently.

### Options for the smaller picks

| Dimension | Picked | Runner up | Why the pick |
|---|---|---|---|
| Market shape | single `all` / `ye` / `sa` | multi select list | Matches the plan; "all" stays explicit; a third market can be added to the list |
| Show or hide | `visible` switch | publish and unpublish only | Keeps a "ready but parked" state that editors can see |
| Ordering | drag lists (`orderRank`) | number field | Easier for non technical editors; no ties |
| Home picks | `showOnHome` switch | curated lists on a Home document | One place to order; hidden items cannot linger in a list |
| Slugs | one shared English slug | slug per language | Clean shareable links; language switch is a prefix swap |
| Saudi order | derived from market | separate Saudi order | No extra field; market already says it |
| Clients | own type with `logoApproved` | plain text | One spelling, one logo permission; fake logos impossible by design |
| Fixed pages | typed singletons | page builder | Editors cannot break layouts; pages always exist |
| FAQ | reusable `faq` documents | inline lists | One source for answers and FAQ structured data |
| SEO fields | optional with fallback | required | Never blank, no busywork |
| Saudi copy | override group in site settings | settings doc per market | Shared values stay single |
| Testimonial language | original plus marked translation | both as equals | Honest about what the client actually said |
| Missing text | blocks publishing | warning | Enforces "no untranslated text" at the source |
| Agent drafts | process, Contributor role on Growth | Growth now | No cost during the build; gap is known and recorded |
| Language pick in GROQ | `select($locale == "ar" => x.ar, x.en)` | both arms explicit | TypeGen types `x[$locale]` as an array; `select` types as the field type, and `$locale` is narrowed so the default arm is safe |
