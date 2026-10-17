import { defineQuery } from "next-sanity";

import { siteSettingsDoc } from "./fragments";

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
  email,
  "phone": select($market == "sa" => coalesce(sa.phone, phone), phone),
  "whatsapp": select($market == "sa" => coalesce(sa.whatsapp, whatsapp), whatsapp),
  "socialLinks": socialLinks[]{ platform, url },
  "stats": stats{ projects, yearsExperience, clients, markets, teamSize },
  "defaultSeo": {
    "description": select($locale == "ar" => defaultSeo.description.ar, defaultSeo.description.en),
    "image": defaultSeo.shareImage.asset
  }
}`);
