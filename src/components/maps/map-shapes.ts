import {
  atY,
  edge,
  go,
  type GlyphPoint,
} from "@/components/brand/art/geometry";
import { facet, type ArtShape } from "@/components/brand/art/kit";
import type { CountryMapData, MapCity } from "@/lib/maps";
import { projectionOf } from "@/lib/maps/project";

// The country map's geometry (spec 0020.3, AC-M3), pure, so the tests walk
// the same pins the page draws. The coast is geography, not a kit shape.

const PIN = { main: 34, city: 24 } as const;

/**
 * The rings: the main city's own, and the highlight on the pressed city,
 * which is `highlight` round the main city and `small` times that elsewhere.
 */
export const RING = { main: 28, highlight: 38, small: 0.6 } as const;

export interface PlacedCity {
  city: MapCity;
  /** The city centre, which is the pin's tip. */
  at: GlyphPoint;
  /** The pin's middle, which rings centre on. */
  middle: GlyphPoint;
  pin: ArtShape;
  /** The main city's own ring, else null. */
  ring: ArtShape | null;
  /** The label's anchor point. */
  label: GlyphPoint;
}

/**
 * A pin: one facet standing on its tip, its sides on the V's two wing end
 * angles, its top level.
 */
function pinAt(tip: GlyphPoint, height: number, order: number): ArtShape {
  const top = tip[1] - height;
  return facet([tip, atY(tip, edge.d, top), atY(tip, edge.c, top)], {
    fill: "light",
    stroke: "lead",
    order,
  });
}

const distance = (a: GlyphPoint, b: GlyphPoint) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

export interface MapGeometry {
  width: number;
  height: number;
  /** The outline as one SVG path, every ring closed. */
  land: string;
  /** The main city first, then the others by distance from it. */
  cities: PlacedCity[];
  /** The main city, and how far the land reaches from it. */
  origin: GlyphPoint;
  reach: number;
}

export function mapGeometry(country: CountryMapData): MapGeometry {
  const { width, height, project } = projectionOf(country);
  const main = country.cities.find((city) => city.main);
  if (!main) throw new Error(`${country.code} has no main city.`);
  const origin = project([main.lon, main.lat]);
  const rings = country.outline.map((ring) => ring.map(project));
  const land = rings
    .map(
      (ring) =>
        `M${ring.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`,
    )
    .join("");
  const cities = country.cities
    .map((city) => ({ city, at: project([city.lon, city.lat]) }))
    .sort((a, b) => distance(a.at, origin) - distance(b.at, origin))
    .map(({ city, at }, order): PlacedCity => {
      const tall = city.main ? PIN.main : PIN.city;
      const middle = go(at, 90, tall * 0.62);
      const gap = RING.highlight * (city.main ? 1 : RING.small) + 7;
      return {
        city,
        at,
        middle,
        pin: pinAt(at, tall, order),
        ring: city.main
          ? {
              kind: "eye",
              polys: [],
              circles: [
                {
                  cx: middle[0],
                  cy: middle[1],
                  r: RING.main,
                  stroke: "line",
                },
              ],
              part: "main-ring",
              order,
            }
          : null,
        label: [middle[0] + (city.label === "east" ? gap : -gap), middle[1]],
      };
    });
  return {
    width,
    height,
    land,
    cities,
    origin,
    reach: Math.max(...rings.flat().map((p) => distance(p, origin))),
  };
}

/** Every kit shape of the map, for the kit rules (spec 0020, AC-1). */
export function shapes(country: CountryMapData): ArtShape[] {
  return mapGeometry(country).cities.flatMap(({ pin, ring }) =>
    ring ? [ring, pin] : [pin],
  );
}
