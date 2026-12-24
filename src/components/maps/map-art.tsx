import { useId, type CSSProperties } from "react";

import { pupil } from "@/components/brand/icons/draw-logo";
import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";
import type { CountryMapData } from "@/lib/maps";

import { DEPTH, EDGE, HOLE_STEP, mapGeometry, PIN, RING } from "./map-shapes";

/** The holes arrive in this many steps, outwards from the main city. */
const WAVES = 8;

const move = ([x, y]: readonly [number, number], by = 1) =>
  `translate(${x * by} ${y * by})`;

/**
 * One country as a thick slab of metal, with its cities as small brass eyes
 * (spec 0021.2, AC-I10; its behaviour is spec 0020.3). Light comes from the
 * upper left, as in the pictures: it catches the edge on that side, and the
 * side below and to the right is in shade. Never mirrored: geography keeps
 * its east and west. The picker marks the pressed city with `data-on` and
 * moves `.map-highlight`; the server marks the main one. map.css holds the
 * materials and the motion.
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
  const { width, height, land, sides, holes, cities, origin, reach } =
    mapGeometry(country);
  const [cx, cy] = origin;
  const ref = (name: string) => `#${id}${name}`;
  const url = (name: string) => `url(${ref(name)})`;
  const slab = <use href={ref("land")} />;

  return (
    <div
      className="map-box"
      // The skipped box keeps the map's shape at any width, so the page does
      // not shift when it first paints.
      style={{
        aspectRatio: `${width} / ${height}`,
        containIntrinsicSize: `auto ${width}px auto ${height}px`,
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        data-art="country-map"
        data-art-state="rest"
        className="country-map"
        direction="ltr"
        role="img"
        aria-label={words.label(country.name[locale])}
      >
        <defs>
          <path id={`${id}land`} d={land} />
          <g id={`${id}holes`}>
            {holes.map((d, size) => (
              <path key={size} className={`map-hole-${size + 1}`} d={d} />
            ))}
          </g>
          <clipPath id={`${id}top`}>{slab}</clipPath>
          <clipPath id={`${id}lit`}>
            <use href={ref("land")} transform={move(EDGE)} />
          </clipPath>
          <linearGradient
            id={`${id}face`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2={Math.round(width * 0.8)}
            y2={height}
          >
            <stop className="map-face-1" />
            <stop className="map-face-2" offset=".5" />
            <stop className="map-face-3" offset="1" />
          </linearGradient>
          <linearGradient id={`${id}brass`} x2="1" y2="1">
            <stop className="map-brass-1" />
            <stop className="map-brass-2" offset=".45" />
            <stop className="map-brass-3" offset="1" />
          </linearGradient>
          <filter id={`${id}soft`} x="-10%" y="-10%" width="120%" height="125%">
            <feGaussianBlur stdDeviation="11" />
          </filter>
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
          {/* A pin: a brass stud with the logo's eye cut into it. */}
          <g id={`${id}eye`}>
            <circle className="map-seat" cx="3" cy="4.5" r={PIN.city + 0.5} />
            <circle r={PIN.city} fill={url("brass")} />
            <circle className="map-well" r="7.4" />
            <path className="map-pupil" d={pupil([0, 0], 5)} />
          </g>
        </defs>

        <g className="map-shadow" filter={url("soft")}>
          <use href={ref("land")} transform={move(DEPTH, 1.45)} />
        </g>
        <g className="map-side">
          <use href={ref("land")} transform={move(DEPTH)} />
          <use href={ref("land")} transform={move(DEPTH, 0.5)} />
          {sides.map((d, tone) => (
            <path key={tone} className={`map-side-${tone + 1}`} d={d} />
          ))}
        </g>
        <g clipPath={url("top")}>
          <use className="map-edge-lit" href={ref("land")} />
          <use
            className="map-edge-dark"
            href={ref("land")}
            transform={move(EDGE)}
          />
          <g clipPath={url("lit")}>
            <use
              href={ref("land")}
              transform={move(EDGE, -1)}
              fill={url("face")}
            />
          </g>
        </g>
        <g
          className="map-holes"
          mask={url("reveal")}
          strokeDasharray={`0 ${HOLE_STEP}`}
        >
          <use className="map-hole-lit" href={ref("holes")} x="1" y="1.2" />
          <use className="map-hole" href={ref("holes")} />
        </g>

        <g
          className="map-highlight"
          style={{ transform: `translate(${cx}px, ${cy}px) scale(1)` }}
        >
          <circle r={RING.highlight} />
        </g>
        {cities.map(({ city, at: [x, y], label, atSea }, order) => (
          <g
            key={city.id}
            className="map-city"
            data-city={city.id}
            data-main={city.main ? "" : undefined}
            data-on={city.main ? "" : undefined}
            data-sea={atSea ? "" : undefined}
            data-x={x}
            data-y={y}
            data-ring={city.main ? 1 : RING.small}
          >
            <g transform={move([x, y])}>
              {city.main ? <circle className="map-ring" r={RING.main} /> : null}
              <use className="map-pin" href={ref("eye")} />
            </g>
            <text
              className="map-label"
              style={{ "--i": order } as CSSProperties}
              x={label[0]}
              y={label[1]}
              textAnchor={city.label === "east" ? "start" : "end"}
              dominantBaseline="central"
            >
              {city.name[locale]}
              {city.id === studioCity ? (
                <tspan className="map-studio" x={label[0]} dy="1.3em">
                  {words.studio}
                </tspan>
              ) : null}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
