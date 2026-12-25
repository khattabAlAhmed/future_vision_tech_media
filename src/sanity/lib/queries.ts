import { defineQuery } from "next-sanity";

import {
  ambientVideoProjection,
  gulfReady,
  clientProjection,
  imageProjection,
  marketFilter,
  marketOrder,
  sectorsProjection,
  seoProjectionCoverImage,
  sideFilter,
  sidesProjection,
  siteSettingsDoc,
  visibleFilter,
  youtubeVideoProjection,
} from "./fragments";

// GROQ queries, each written with `defineQuery` so TypeGen can type its result.
// Every param a query declares is always passed, as a primitive.

// Params: $locale, $market. On the Saudi version a filled override wins.
// Tags: siteSettings.
export const siteSettingsQuery = defineQuery(`${siteSettingsDoc}{
  "brandFull": select($locale == "ar" => brandFull.ar, brandFull.en),
  "brandShort": select($locale == "ar" => brandShort.ar, brandShort.en),
  "headline": select(
    $market == "sa" => coalesce(
      select($locale == "ar" => sa.headline.ar, sa.headline.en),
      select($locale == "ar" => headline.ar, headline.en)
    ),
    select($locale == "ar" => headline.ar, headline.en)
  ),
  "supportingLine": select(
    $market == "sa" => coalesce(
      select($locale == "ar" => sa.supportingLine.ar, sa.supportingLine.en),
      select($locale == "ar" => supportingLine.ar, supportingLine.en)
    ),
    select($locale == "ar" => supportingLine.ar, supportingLine.en)
  ),
  "tagline": select(
    $market == "sa" => select($locale == "ar" => sa.tagline.ar, sa.tagline.en),
    null
  ),
  email,
  "phone": select($market == "sa" => coalesce(sa.phone, phone), phone),
  "whatsapp": select($market == "sa" => coalesce(sa.whatsapp, whatsapp), whatsapp),
  "socialLinks": socialLinks[]{ platform, url },
  "stats": stats{ projects, yearsExperience, clients, markets, teamSize },
  "defaultSeo": {
    "description": select($locale == "ar" => defaultSeo.description.ar, defaultSeo.description.en),
    "image": defaultSeo.shareImage{asset, hotspot, crop}
  },
  foundedYear,
  "doors": {
    "built": select($locale == "ar" => doors.built.intro.ar, doors.built.intro.en),
    "seen": select($locale == "ar" => doors.seen.intro.ar, doors.seen.intro.en)
  },
  "logo": logo{asset, hotspot, crop},
  "city": select($locale == "ar" => address.locality.ar, address.locality.en),
  "heroClip": heroClip{ ${ambientVideoProjection} },
  "showreel": showreel{ ${youtubeVideoProjection} },
  "countryMap": {
    "show": coalesce(countryMap.show, true),
    "heading": select(
      $market == "sa" => coalesce(
        select($locale == "ar" => sa.countryMapHeading.ar, sa.countryMapHeading.en),
        select($locale == "ar" => countryMap.heading.ar, countryMap.heading.en)
      ),
      select($locale == "ar" => countryMap.heading.ar, countryMap.heading.en)
    ),
    "intro": select(
      $market == "sa" => coalesce(
        select($locale == "ar" => sa.countryMapIntro.ar, sa.countryMapIntro.en),
        select($locale == "ar" => countryMap.intro.ar, countryMap.intro.en)
      ),
      select($locale == "ar" => countryMap.intro.ar, countryMap.intro.en)
    )
  },
  studioCity
}`);

// Params: $locale. The company facts for structured data and llms.txt
// (spec 0006, AC-8). Both phone numbers on every edition, so the facts never
// differ between editions, only the language does.
// Tags: siteSettings.
export const organizationQuery = defineQuery(`${siteSettingsDoc}{
  "brandFull": select($locale == "ar" => brandFull.ar, brandFull.en),
  "brandShort": select($locale == "ar" => brandShort.ar, brandShort.en),
  foundedYear,
  "logo": logo{asset},
  "address": address{
    "streetAddress": select($locale == "ar" => streetAddress.ar, streetAddress.en),
    "locality": select($locale == "ar" => locality.ar, locality.en),
    "region": select($locale == "ar" => region.ar, region.en),
    postalCode
  },
  email,
  phone,
  whatsapp,
  "saPhone": sa.phone,
  "saWhatsapp": sa.whatsapp,
  "sameAs": socialLinks[].url,
  "description": select($locale == "ar" => defaultSeo.description.ar, defaultSeo.description.en),
  "stats": stats{ projects, yearsExperience, clients, markets, teamSize }
}`);

// Params: $locale, $market, $includeHidden, $side (null for both sides).
// Tags: service, siteSettings.
export const servicesListQuery = defineQuery(`*[
  _type == "service" && ${visibleFilter} && ${marketFilter} && ${sideFilter}
] ${marketOrder} {
  _id,
  "slug": slug.current,
  side,
  layer,
  glyph,
  "title": select($locale == "ar" => title.ar, title.en),
  "summary": select($locale == "ar" => summary.ar, summary.en),
  "coverImage": coverImage{ ${imageProjection} },
  showOnHome,
  ${seoProjectionCoverImage}
}`);

// Params: $locale, $market. The slim list the site shell needs (spec 0009,
// AC-16): published, visible services whose market fits, with a side, in
// the doors' order. Never hidden ones, even in draft mode.
// Tags: service.
export const navServicesQuery = defineQuery(`*[
  _type == "service" && visible == true && ${marketFilter} && defined(side) && defined(slug.current)
] ${marketOrder} {
  "slug": slug.current,
  side,
  "title": select($locale == "ar" => title.ar, title.en),
  "summary": select($locale == "ar" => summary.ar, summary.en),
  "coverImage": coverImage{ ${imageProjection} }
}`);

// Params: $market. Published, visible services whose market fits the
// edition, for `generateStaticParams` (spec 0008, AC-3).
// Tags: service.
export const serviceSlugsQuery = defineQuery(`*[
  _type == "service" && visible == true && ${marketFilter} && defined(slug.current)
] ${marketOrder}.slug.current`);

// Params: $locale, $market, $includeHidden, $slug. One service page (spec
// 0008): null when the slug has no service, it is hidden, or its market does
// not fit the edition. `page` names its main page, and the lists from `steps`
// to `kinds` hold what that page shows (spec 0023). `bothLanguages` ignores
// $locale on purpose: a main page may show its Arabic and English side by side.
// Tags: service, siteSettings.
export const servicePageQuery = defineQuery(`*[
  _type == "service" && slug.current == $slug && ${visibleFilter} && ${marketFilter}
][0]{
  _id,
  "slug": slug.current,
  side,
  page,
  market,
  _updatedAt,
  "title": select($locale == "ar" => title.ar, title.en),
  "summary": select($locale == "ar" => summary.ar, summary.en),
  "bothLanguages": select(
    defined(page) => { "title": title{ ar, en }, "summary": summary{ ar, en } },
    null
  ),
  "body": select($locale == "ar" => body.ar, body.en),
  "coverImage": coverImage{ ${imageProjection} },
  layer,
  glyph,
  "specs": specs[]{
    _key,
    "label": select($locale == "ar" => label.ar, label.en),
    "value": select($locale == "ar" => value.ar, value.en)
  },
  "deliverables": deliverables[]{
    _key,
    "title": select($locale == "ar" => title.ar, title.en),
    "text": select($locale == "ar" => text.ar, text.en)
  },
  "steps": steps[]{
    _key,
    "title": select($locale == "ar" => title.ar, title.en),
    "text": select($locale == "ar" => text.ar, text.en)
  },
  "costFactors": costFactors[]{ _key, "text": select($locale == "ar" => ar, en) },
  "needs": needs[]{ _key, "text": select($locale == "ar" => ar, en) },
  "comparison": comparison{
    "intro": select($locale == "ar" => intro.ar, intro.en),
    "other": select($locale == "ar" => other.ar, other.en),
    "ours": select($locale == "ar" => ours.ar, ours.en),
    "rows": rows[]{
      _key,
      "label": select($locale == "ar" => label.ar, label.en),
      "other": select($locale == "ar" => other.ar, other.en),
      "ours": select($locale == "ar" => ours.ar, ours.en)
    }
  },
  "kinds": kinds[]{
    _key,
    plan,
    "title": select($locale == "ar" => title.ar, title.en),
    "text": select($locale == "ar" => text.ar, text.en),
    "parts": parts[]{ _key, "text": select($locale == "ar" => ar, en) }
  },
  "stills": stills[defined(image.asset)]{ _key, ${imageProjection} },
  "reel": select(defined(reel.url) => reel{ ${youtubeVideoProjection} }, null),
  "doorServices": *[
    _type == "service" && ${visibleFilter} && ${marketFilter} && side == ^.side && defined(slug.current)
  ] ${marketOrder} {
    _id,
    "slug": slug.current,
    "title": select($locale == "ar" => title.ar, title.en),
    "summary": select($locale == "ar" => summary.ar, summary.en),
    layer,
    glyph,
    "coverImage": coverImage{ ${imageProjection} }
  },
  "process": select(
    side == "seen" => ${siteSettingsDoc}.doors.seen.process,
    ${siteSettingsDoc}.doors.built.process
  )[]{
    _key,
    "title": select($locale == "ar" => title.ar, title.en),
    "text": select($locale == "ar" => text.ar, text.en)
  },
  "relatedWork": *[
    _type == "work" && ${visibleFilter} && defined(slug.current) && ^._id in services[]._ref
  ] ${marketOrder} [0...3] {
    _id,
    "slug": slug.current,
    "title": select($locale == "ar" => title.ar, title.en),
    year,
    "coverImage": coverImage{ ${imageProjection} },
    "clientName": select($locale == "ar" => client->name.ar, client->name.en),
    "serviceTitles": (services[]->)[${visibleFilter} && side == ^.^.side]{
      "title": select($locale == "ar" => title.ar, title.en)
    }.title
  },
  "faq": *[
    _type == "faq" && ${visibleFilter} && ${marketFilter} && ^._id in services[]._ref
  ] | order(orderRank asc) {
    _id,
    "question": select($locale == "ar" => question.ar, question.en),
    "answer": select($locale == "ar" => answer.ar, answer.en),
    "answerText": pt::text(select($locale == "ar" => answer.ar, answer.en))
  },
  ${seoProjectionCoverImage}
}`);

// Params: $locale, $market, $includeHidden, $side. What a door overview
// needs beyond its services (spec 0019, AC-D4, AC-D5, AC-D6, AC-D9, AC-D10):
// the door's steps, the Seen hero still, the showreel and the work linked to
// one of the door's visible services. Work is never filtered by market, only
// ordered (Saudi first on /sa).
// Tags: siteSettings, work, client, service.
export const doorWorldQuery = defineQuery(`{
  "process": select(
    $side == "seen" => ${siteSettingsDoc}.doors.seen.process,
    ${siteSettingsDoc}.doors.built.process
  )[]{
    _key,
    "title": select($locale == "ar" => title.ar, title.en),
    "text": select($locale == "ar" => text.ar, text.en)
  },
  "heroImage": ${siteSettingsDoc}.doors.seen.heroImage{ ${imageProjection} },
  "showreel": select(
    defined(${siteSettingsDoc}.showreel.url) => ${siteSettingsDoc}.showreel{ ${youtubeVideoProjection} },
    null
  ),
  "work": *[
    _type == "work" && ${visibleFilter} && defined(slug.current)
    && count((services[]->)[${visibleFilter} && side == $side]) > 0
  ] ${marketOrder} [0...3] {
    _id,
    "slug": slug.current,
    "title": select($locale == "ar" => title.ar, title.en),
    year,
    "coverImage": coverImage{ ${imageProjection} },
    "clientName": select($locale == "ar" => client->name.ar, client->name.en),
    "serviceTitles": (services[]->)[${visibleFilter} && side == $side]{
      "title": select($locale == "ar" => title.ar, title.en)
    }.title
  }
}`);

// Params: $locale, $market, $includeHidden. No market filter: every visible
// case study shows on both versions, Saudi work first on /sa.
// Tags: work, service, sector, client.
export const workListQuery = defineQuery(`*[
  _type == "work" && ${visibleFilter}
] ${marketOrder} {
  _id,
  "slug": slug.current,
  "title": select($locale == "ar" => title.ar, title.en),
  "summary": select($locale == "ar" => summary.ar, summary.en),
  year,
  "coverImage": coverImage{ ${imageProjection} },
  ${sidesProjection},
  ${sectorsProjection},
  ${clientProjection}
}`);

// Params: $locale, $market, $includeHidden, $slug. One case study (spec
// 0013): null when the slug has no work or it is hidden. No market filter.
// `next` is the following case study in dashboard order, else the first.
// Tags: work, service, sector, client, siteSettings.
export const workPageQuery = defineQuery(`*[
  _type == "work" && slug.current == $slug && ${visibleFilter}
][0]{
  _id,
  "slug": slug.current,
  market,
  year,
  _updatedAt,
  "title": select($locale == "ar" => title.ar, title.en),
  "summary": select($locale == "ar" => summary.ar, summary.en),
  "challenge": select($locale == "ar" => challenge.ar, challenge.en),
  "approach": select($locale == "ar" => approach.ar, approach.en),
  "result": select($locale == "ar" => result.ar, result.en),
  "metrics": metrics[]{
    _key,
    value,
    "label": select($locale == "ar" => label.ar, label.en)
  },
  "coverImage": coverImage{ ${imageProjection} },
  "heroVideo": heroVideo{ ${youtubeVideoProjection} },
  "gallery": gallery[]{
    _key,
    _type,
    _type == "accessibleImage" => { ${imageProjection} },
    _type == "youtubeVideo" => { ${youtubeVideoProjection} }
  },
  "services": (services[]->)[${visibleFilter} && defined(slug.current)]{
    "slug": slug.current,
    side,
    "title": select($locale == "ar" => title.ar, title.en)
  },
  ${sidesProjection},
  ${sectorsProjection},
  ${clientProjection},
  "next": coalesce(
    *[_type == "work" && visible == true && defined(slug.current) && orderRank > ^.orderRank] | order(orderRank asc)[0],
    *[_type == "work" && visible == true && defined(slug.current) && _id != ^._id] | order(orderRank asc)[0]
  ){
    "slug": slug.current,
    "title": select($locale == "ar" => title.ar, title.en),
    "coverImage": coverImage{ ${imageProjection} }
  },
  ${seoProjectionCoverImage}
}`);

// No params. Published, visible case study slugs, for `generateStaticParams`.
// Tags: work.
export const workSlugsQuery = defineQuery(
  `*[_type == "work" && visible == true && defined(slug.current)].slug.current`,
);

// No params. Which pages that need content to exist have it: the work
// listing (one visible case study) and About (its story in both languages).
// The nav and the sitemap hide the others (spec 0013, AC-5; spec 0014, AC-4).
// Tags: work, siteSettings.
export const contentPresenceQuery = defineQuery(`{
  "work": count(*[_type == "work" && visible == true && defined(slug.current)]) > 0,
  "about": count(*[_id == "siteSettings" && count(about.story.ar) > 0 && count(about.story.en) > 0]) > 0,
  "gulf": count(*[_id == "siteSettings" && ${gulfReady}]) > 0
}`);

// Params: $locale, $market, $includeHidden. The Working with Gulf clients
// page (spec 0018): the intro and the complete topics, in dashboard order.
// Tags: siteSettings.
export const gulfPageQuery = defineQuery(`${siteSettingsDoc}{
  "ready": ${gulfReady},
  "intro": select($locale == "ar" => gulf.intro.ar, gulf.intro.en),
  "topics": gulf.topics[defined(topic)]{
    _key,
    topic,
    "title": select($locale == "ar" => title.ar, title.en),
    "text": select($locale == "ar" => text.ar, text.en)
  }
}`);

// Params: $locale, $market, $includeHidden. The About page (spec 0014): the
// story, process and commitments from site settings, the shared numbers,
// and the visible team members whose market fits. Members without a photo
// are left out, since the photos must be real.
// Tags: siteSettings, teamMember.
export const aboutPageQuery = defineQuery(`{
  "about": ${siteSettingsDoc}{
    foundedYear,
    "story": select($locale == "ar" => about.story.ar, about.story.en),
    "process": about.process[]{
      _key,
      "title": select($locale == "ar" => title.ar, title.en),
      "text": select($locale == "ar" => text.ar, text.en)
    },
    "commitments": about.commitments[]{
      _key,
      value,
      "title": select($locale == "ar" => title.ar, title.en),
      "text": select($locale == "ar" => text.ar, text.en)
    },
    "stats": stats{ projects, yearsExperience, clients, markets, teamSize }
  },
  "team": *[
    _type == "teamMember" && ${visibleFilter} && ${marketFilter} && defined(photo.image.asset)
  ] ${marketOrder} {
    _id,
    "name": select($locale == "ar" => name.ar, name.en),
    "role": select($locale == "ar" => role.ar, role.en),
    "bio": select($locale == "ar" => bio.ar, bio.en),
    "photo": photo{ ${imageProjection} }
  }
}`);

// Params: $locale, $market, $includeHidden. The quote always shows in the
// page language; `isTranslated` only drives a "translated" label.
// Tags: testimonial, client.
export const testimonialsListQuery = defineQuery(`*[
  _type == "testimonial" && ${visibleFilter} && ${marketFilter}
] ${marketOrder} {
  _id,
  "quote": select($locale == "ar" => quote.ar, quote.en),
  "isTranslated": originalLanguage != $locale,
  "personName": select($locale == "ar" => personName.ar, personName.en),
  "personRole": select($locale == "ar" => personRole.ar, personRole.en),
  "photo": photo{ ${imageProjection} },
  "video": video{ ${youtubeVideoProjection} },
  showOnHome,
  ${clientProjection}
}`);

// Params: $locale, $market, $includeHidden. The home blocks (spec 0015): the
// services, case studies and testimonials marked "show on home", in
// dashboard order. Work has no market filter (Saudi first on /sa). The
// Gulf clients invite (spec 0018) shows on the Saudi version only.
// Tags: service, work, sector, client, testimonial, siteSettings.
export const homePageQuery = defineQuery(`{
  "gulf": ${siteSettingsDoc}{
    "ready": ${gulfReady},
    "intro": select($locale == "ar" => gulf.intro.ar, gulf.intro.en)
  },
  "services": *[
    _type == "service" && ${visibleFilter} && ${marketFilter} && showOnHome == true && defined(slug.current)
  ] ${marketOrder} {
    _id,
    "slug": slug.current,
    side,
    "title": select($locale == "ar" => title.ar, title.en)
  },
  "work": *[
    _type == "work" && ${visibleFilter} && showOnHome == true && defined(slug.current)
  ] ${marketOrder} [0...4] {
    _id,
    "slug": slug.current,
    "title": select($locale == "ar" => title.ar, title.en),
    "summary": select($locale == "ar" => summary.ar, summary.en),
    year,
    "coverImage": coverImage{ ${imageProjection} },
    ${sidesProjection},
    ${sectorsProjection},
    ${clientProjection}
  },
  "testimonials": *[
    _type == "testimonial" && ${visibleFilter} && ${marketFilter} && showOnHome == true
  ] ${marketOrder} [0...3] {
    _id,
    "quote": select($locale == "ar" => quote.ar, quote.en),
    "isTranslated": originalLanguage != $locale,
    "personName": select($locale == "ar" => personName.ar, personName.en),
    "personRole": select($locale == "ar" => personRole.ar, personRole.en),
    "photo": photo{ ${imageProjection} },
    ${clientProjection}
  }
}`);

// Params: $ids, $types, $locale. What the sitemap and llms.txt list (spec
// 0006): the singletons behind fixed pages, and the newest visible document
// of listing types, for `lastmod`. Each content entry in the SEO route
// registry adds its own `"<type>"` list here, ordered by orderRank, with the
// `select($locale == "ar" => x.ar, x.en)` spelling.
// Tags: `seoRouteTags()` in src/lib/seo/routes.ts.
export const seoRoutesQuery = defineQuery(`{
  "fixed": *[_id in $ids]{ _id, _updatedAt },
  "listings": *[_type in $types && visible == true] | order(_updatedAt desc)[0]._updatedAt,
  "items": {
    "service": *[_type == "service" && visible == true && defined(slug.current)] | order(orderRank asc){
      "slug": slug.current,
      market,
      _updatedAt,
      "title": select($locale == "ar" => title.ar, title.en),
      "summary": select($locale == "ar" => summary.ar, summary.en)
    },
    "work": *[_type == "work" && visible == true && defined(slug.current)] | order(orderRank asc){
      "slug": slug.current,
      market,
      _updatedAt,
      "title": select($locale == "ar" => title.ar, title.en),
      "summary": select($locale == "ar" => summary.ar, summary.en)
    }
  },
  "present": {
    "about": count(*[_id == "siteSettings" && count(about.story.ar) > 0 && count(about.story.en) > 0]) > 0,
    "gulf": count(*[_id == "siteSettings" && ${gulfReady}]) > 0
  }
}`);

// Params: $locale. What llms.txt adds under a service that has a main page
// (spec 0023, AC-6): what the client receives and what affects the cost. Its
// own query, so the sitemap never reads these words.
// Tags: service.
export const llmsServicesQuery = defineQuery(`*[
  _type == "service" && visible == true && defined(slug.current) && defined(page)
]{
  "slug": slug.current,
  side,
  page,
  "receives": deliverables[]{
    "text": select($locale == "ar" => title.ar, title.en)
  }.text,
  "costFactors": costFactors[]{
    "text": select($locale == "ar" => ar, en)
  }.text
}`);

// No params. Every redirect, checked only when a path would otherwise 404
// (spec 0006, AC-13).
// Tags: redirect.
export const redirectsQuery = defineQuery(`*[_type == "redirect"]{
  from,
  exact,
  to,
  permanent
}`);
