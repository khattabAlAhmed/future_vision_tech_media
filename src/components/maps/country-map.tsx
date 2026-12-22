import { stegaClean } from "next-sanity";

import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { Text } from "@/components/ui/text";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";
import type { CountryMapData } from "@/lib/maps";

import { CityPicker } from "./city-picker";
import { MapArt } from "./map-art";

/** The map's words from site settings, the Saudi overrides already applied. */
export interface MapContent {
  countryMap?: {
    show?: boolean | null;
    heading?: string | null;
    intro?: string | null;
  } | null;
  studioCity?: string | null;
}

/**
 * The city to label as the studio's: only on the Yemen map, and only when
 * site settings name it. The Saudi map never carries one (spec 0020.3,
 * AC-M6), since nothing may hint at a Saudi office.
 */
export function studioCityOn(
  country: CountryMapData,
  studioCity: string | null | undefined,
): string | null {
  const id = stegaClean(studioCity);
  return country.code === "YE" && country.cities.some((c) => c.id === id)
    ? (id ?? null)
    : null;
}

/** The map and its city list, without a section around them. */
export function CountryMap({
  country,
  locale,
  heading,
  intro,
  studioCity,
}: {
  country: CountryMapData;
  locale: Locale;
  heading: React.ReactNode;
  intro?: string | null;
  studioCity?: string | null;
}) {
  const words = dictionaryFor(locale).art.map;
  const studio = studioCityOn(country, studioCity);
  const cities = [...country.cities]
    .sort((a, b) => Number(b.main) - Number(a.main))
    .map(({ id, name, timeZone }) => ({
      id,
      name: name[locale],
      timeZone,
      ...(id === studio ? { note: words.studio } : {}),
    }));
  return (
    <CityPicker
      cities={cities}
      locale={locale}
      words={{ cities: words.cities, localTime: words.localTime }}
      heading={heading}
      intro={intro?.trim() ? <Text tone="muted">{intro}</Text> : null}
      map={
        <ArtTrigger>
          <MapArt
            country={country}
            locale={locale}
            words={words}
            studioCity={studio}
          />
        </ArtTrigger>
      }
    />
  );
}

/**
 * The country map section (spec 0020.3, AC-M6): home and contact pass the
 * edition's country, the Gulf clients page always Saudi Arabia. Nothing
 * renders when site settings hide it or the market has no country. With no
 * heading in site settings, the map's own name is the heading.
 */
export function CountryMapSection({
  country,
  content,
  locale,
}: {
  country: CountryMapData | null;
  content: MapContent | null | undefined;
  locale: Locale;
}) {
  if (!country || content?.countryMap?.show === false) return null;
  const { label } = dictionaryFor(locale).art.map;
  return (
    <Section aria-labelledby="country-map">
      <Container>
        <CountryMap
          country={country}
          locale={locale}
          heading={
            <Heading level={2} size="display-2" id="country-map">
              {content?.countryMap?.heading?.trim()
                ? content.countryMap.heading
                : label(country.name[locale])}
            </Heading>
          }
          intro={content?.countryMap?.intro}
          studioCity={content?.studioCity}
        />
      </Container>
    </Section>
  );
}
