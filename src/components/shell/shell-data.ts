import "server-only";

import { cacheLife } from "next/cache";

import type { Locale, Market } from "@/lib/i18n/editions";
import { groupBySide, type ContentPresence } from "@/lib/nav/nav";
import { fetchSanity } from "@/sanity/lib/fetch";
import { navServicesQuery, contentPresenceQuery } from "@/sanity/lib/queries";
import { getSiteSettings } from "@/sanity/lib/site-settings";

// What the header and footer read (spec 0009, AC-16): published content
// only, never drafts, so every page stays prerendered. Both reads are cached
// by tag, so a publish refreshes the shell on every page.

/**
 * The edition's services split into the two doors, or `null` when the read
 * fails (the doors and footer columns then hide). An empty door is a valid
 * content state and is not logged.
 */
export async function getNavServices(locale: Locale, market: Market) {
  try {
    const services = await fetchSanity({
      query: navServicesQuery,
      params: { locale, market },
      tags: ["service"],
      perspective: "published",
      stega: false,
    });
    return groupBySide(services);
  } catch (error) {
    console.error("Reading the navigation services failed.", error);
    return null;
  }
}

export type NavServices = NonNullable<
  Awaited<ReturnType<typeof getNavServices>>
>;

/**
 * Which listing pages have content, so a nav item with `requires` shows only
 * when its page exists (spec 0013, AC-5). A failed read hides those items.
 */
export async function getContentPresence(): Promise<ContentPresence> {
  try {
    const present = await fetchSanity({
      query: contentPresenceQuery,
      tags: ["work", "siteSettings"],
      perspective: "published",
      stega: false,
    });
    return {
      work: present.work === true,
      about: present.about === true,
      gulf: present.gulf === true,
    };
  } catch (error) {
    console.error("Reading which listings have content failed.", error);
    return {};
  }
}

export async function getShellData(locale: Locale, market: Market) {
  const [settings, services, present] = await Promise.all([
    getSiteSettings(locale, market),
    getNavServices(locale, market),
    getContentPresence(),
  ]);
  return { settings, services, present };
}

export type ShellSettings = Awaited<ReturnType<typeof getSiteSettings>>;

/** The current year for the copyright line, refreshed daily. */
export async function copyrightYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
