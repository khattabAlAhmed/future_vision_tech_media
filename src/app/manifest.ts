import type { MetadataRoute } from "next";

import { brandHex } from "@/lib/brand/colors";
import { compactBrand } from "@/lib/nav/nav";
import { getSiteSettings } from "@/sanity/lib/site-settings";

// The web manifest (spec 0020.4, AC-Y6). One file for every edition, so it
// carries both name forms, Arabic first; the short name under a home screen
// icon is Arabic, the site's default language. `/` opens the visitor's own
// edition. The names are managed content, so a build with no settings fails
// rather than ship a nameless app.
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const [ar, en] = await Promise.all([
    getSiteSettings("ar", "ye"),
    getSiteSettings("en", "ye"),
  ]);
  const arabic = ar?.brandShort?.trim();
  const english = en?.brandShort?.trim();
  if (!arabic || !english) {
    throw new Error("Site settings could not be read for the web manifest.");
  }
  return {
    name: `${arabic} / ${english}`,
    short_name: compactBrand(arabic),
    lang: "ar",
    dir: "auto",
    start_url: "/",
    display: "browser",
    background_color: brandHex["ink-950"],
    theme_color: brandHex["ink-950"],
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
      {
        src: "/icon/maskable",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
