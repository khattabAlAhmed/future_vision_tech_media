// Shared GROQ pieces, interpolated into the `defineQuery` templates in
// queries.ts. They must stay plain string constants (no functions), so TypeGen
// can still read every query. Every page reads content through these: no page
// writes its own language, market or visibility rule.
//
// Language is picked inline, by convention, and only in this spelling:
// `"title": select($locale == "ar" => title.ar, title.en)`. TypeGen types it
// as the plain field (`string | null`); the bracket form would be typed as an
// array. ESLint (eslint.config.mjs) rejects the bracket form and an "en" arm.

/** The one site settings document. */
export const siteSettingsDoc = `*[_type == "siteSettings" && _id == "siteSettings"][0]`;

/**
 * Inside site settings: the Gulf clients page exists (spec 0018): the intro
 * in both languages and at least one complete topic.
 */
export const gulfReady = `(defined(gulf.intro.ar) && defined(gulf.intro.en) && count(gulf.topics[defined(topic) && defined(title.ar) && defined(title.en) && defined(text.ar) && defined(text.en)]) > 0)`;

/** Hidden items only show in draft mode ($includeHidden). */
export const visibleFilter = `($includeHidden == true || visible == true)`;

/** Market rule for everything except work. */
export const marketFilter = `market in ["all", $market]`;

/** Pipe piece after the filter: Saudi items first on /sa, then drag order. */
export const marketOrder = `| order(select($market == "sa" && market == "sa" => 0, 1) asc, orderRank asc)`;

/** Optional Built or Seen filter on services ($side null means both). */
export const sideFilter = `($side == null || side == $side)`;

/**
 * Inside an `accessibleImage` projection: the image, its alt in the page
 * language, and the tiny blurred preview shown while it loads (spec 0007).
 */
export const imageProjection = `"image": image{asset, hotspot, crop}, "alt": select($locale == "ar" => alt.ar, alt.en), decorative, "lqip": image.asset->metadata.lqip`;

/** Inside a `youtubeVideo` projection: what the player needs (spec 0007). */
export const youtubeVideoProjection = `url, "title": select($locale == "ar" => title.ar, title.en), duration, "poster": poster{ ${imageProjection} }`;

/** Inside an `ambientVideo` projection: the clip files and the poster (spec 0007). */
export const ambientVideoProjection = `"mp4": mp4.asset->url, "webm": webm.asset->url, "poster": poster{ ${imageProjection} }`;

const seoTitle = `"title": coalesce(
  select($locale == "ar" => seo.title.ar, seo.title.en),
  select($locale == "ar" => title.ar, title.en)
)`;

const seoDescription = `"description": coalesce(
  select($locale == "ar" => seo.description.ar, seo.description.en),
  select($locale == "ar" => summary.ar, summary.en),
  select($locale == "ar" => ${siteSettingsDoc}.defaultSeo.description.ar, ${siteSettingsDoc}.defaultSeo.description.en)
)`;

/** Tech or media for work, from its visible linked services. Empty means no badge. */
export const sidesProjection = `"sides": array::unique((services[]->)[${visibleFilter} && defined(side)].side)`;

/** Visible linked sectors only. */
export const sectorsProjection = `"sectors": (sectors[]->)[${visibleFilter}]{
  "slug": slug.current,
  "title": select($locale == "ar" => title.ar, title.en)
}`;

/** Client name always; the logo only when approved, with the name as its alt. */
export const clientProjection = `"client": client->{
  "name": select($locale == "ar" => name.ar, name.en),
  country,
  "logo": select(logoApproved == true => logo.asset, null),
  "logoAlt": select($locale == "ar" => name.ar, name.en)
}`;

// Never empty SEO values: the item's own SEO, then its content, then the site
// defaults. One constant per image field, so TypeGen still sees plain strings.
// Any query using these must also be tagged `siteSettings`. The image keeps its
// hotspot and crop for the share image URL; `select(defined(...asset))` skips
// an emptied image field, which `coalesce` would pick (spec 0006, AC-2).

/** SEO for types whose image is `coverImage` (service, work). */
export const seoProjectionCoverImage = `"seo": {
  ${seoTitle},
  ${seoDescription},
  "image": select(
    defined(seo.shareImage.asset) => seo.shareImage{asset, hotspot, crop},
    defined(coverImage.image.asset) => coverImage.image{asset, hotspot, crop},
    ${siteSettingsDoc}.defaultSeo.shareImage{asset, hotspot, crop}
  )
}`;

/** SEO for types whose image is `image` (sector). */
export const seoProjectionImage = `"seo": {
  ${seoTitle},
  ${seoDescription},
  "image": select(
    defined(seo.shareImage.asset) => seo.shareImage{asset, hotspot, crop},
    defined(image.image.asset) => image.image{asset, hotspot, crop},
    ${siteSettingsDoc}.defaultSeo.shareImage{asset, hotspot, crop}
  )
}`;
