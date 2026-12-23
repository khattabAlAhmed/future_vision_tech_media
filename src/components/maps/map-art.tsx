import { useId, type CSSProperties } from "react";

import { ArtFrame } from "@/components/brand/art/art-frame";
import { fixed } from "@/components/brand/art/geometry";
import { ArtShapes } from "@/components/brand/art/render";
import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";
import type { CountryMapData } from "@/lib/maps";

import { mapGeometry, RING } from "./map-shapes";

/** The dots arrive in this many steps, outwards from the main city. */
const WAVES = 8;

const one = (value: number) => fixed(value, 1);

/**
 * One country as a dot field inside its coast, with its cities as facet
 * pins (spec 0020.3, AC-M3). The thousands of dots are one pattern on one
 * path. Always `drawn`, never mirrored. The picker marks the pressed city
 * with `data-on` and moves `.map-highlight`; the server marks the main one.
 */
export function MapArt({
  country,
  locale,
  words,
  studioCity,
}: {
  country: CountryMapData;
  locale: Locale;
  words: Dictionary["art"]["map"];
  studioCity?: string | null;
}) {
  // Several maps can share a page (the design preview), so ids are per map.
  const id = useId();
  const { width, height, land, cities, origin, reach } = mapGeometry(country);
  const [cx, cy] = origin.map(one) as [number, number];
  const main = cities[0];

  return (
    <ArtFrame
      name="country-map"
      layer="hero"
      rendering="drawn"
      window={{ x: 0, y: 0, width, height }}
      label={words.label(country.name[locale])}
      fixedDirection
      deferred
    >
      <defs>
        <pattern
          id={`${id}dots`}
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <circle className="map-dot" cx="6" cy="6" r="3" />
        </pattern>
        <path id={`${id}land`} d={land} />
        <mask
          id={`${id}reveal`}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width={width}
          height={height}
        >
          {Array.from({ length: WAVES }, (_, i) => (
            <circle
              key={i}
              className="map-wave"
              style={{ "--i": i } as CSSProperties}
              cx={cx}
              cy={cy}
              r={Math.ceil((reach * (i + 1)) / WAVES) + 1}
              fill="white"
            />
          ))}
        </mask>
      </defs>
      <use
        className="map-land"
        href={`#${id}land`}
        fill={`url(#${id}dots)`}
        mask={`url(#${id}reveal)`}
      />
      <use className="map-coast" href={`#${id}land`} />
      {main ? (
        <g
          className="map-highlight"
          style={{
            transform: `translate(${one(main.middle[0])}px, ${one(main.middle[1])}px) scale(1)`,
          }}
        >
          <circle r={RING.highlight} />
        </g>
      ) : null}
      {cities.map(({ city, middle, pin, ring, label }, order) => (
        <g
          key={city.id}
          className="map-city"
          data-city={city.id}
          data-main={city.main ? "" : undefined}
          data-on={city.main ? "" : undefined}
          data-x={one(middle[0])}
          data-y={one(middle[1])}
          data-ring={city.main ? 1 : RING.small}
        >
          <ArtShapes shapes={ring ? [ring, pin] : [pin]} rendering="drawn" />
          <text
            className="art-label"
            style={{ "--i": order } as CSSProperties}
            x={one(label[0])}
            y={one(label[1])}
            textAnchor={city.label === "east" ? "start" : "end"}
            dominantBaseline="central"
          >
            {city.name[locale]}
            {city.id === studioCity ? (
              <tspan className="map-studio" x={one(label[0])} dy="1.3em">
                {words.studio}
              </tspan>
            ) : null}
          </text>
        </g>
      ))}
    </ArtFrame>
  );
}
