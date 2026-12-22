import {
  aboveVPoints,
  svgPoints,
  vEye,
  vFacets,
} from "@/components/hero/v3d/geometry";

import { brandHex, mixHex } from "./colors";

// The logo mark as SVG text with literal colours (spec 0020.4, AC-Y6), for
// icons and share images, where neither React nor CSS variables reach. The
// same geometry as `LogoMark`, never mirrored.

/** The mark's shapes in logo units, to place inside any `<svg>`. */
export function markBody({
  light = `fill="${brandHex["turquoise-400"]}"`,
  dark = `fill="${brandHex["teal-700"]}"`,
  ring = `stroke="${brandHex["turquoise-400"]}"`,
  ringWidth = vEye.ring.width,
}: {
  light?: string;
  dark?: string;
  ring?: string;
  ringWidth?: number;
} = {}): string {
  const { ring: eye, pupil, highlight } = vEye;
  return [
    `<clipPath id="above"><polygon points="${aboveVPoints()}"/></clipPath>`,
    `<mask id="cut" maskUnits="userSpaceOnUse" x="-1" y="-1" width="2" height="2"><rect x="-1" y="-1" width="2" height="2" fill="#fff"/><circle cx="${highlight.cx}" cy="${-highlight.cy}" r="${highlight.r}" fill="#000"/></mask>`,
    `<circle cx="${eye.cx}" cy="${-eye.cy}" r="${eye.r}" fill="none" ${ring} stroke-width="${ringWidth}" clip-path="url(#above)"/>`,
    `<circle cx="${pupil.cx}" cy="${-pupil.cy}" r="${pupil.r}" ${dark} mask="url(#cut)"/>`,
    ...vFacets.map(
      (facet) =>
        `<polygon points="${svgPoints(facet)}" ${facet.top === "turquoise" ? light : dark}/>`,
    ),
  ].join("");
}

/**
 * A square app icon: the mark centred on the dark ground, `width` of the
 * square wide. A maskable icon keeps it inside the central 80% circle.
 */
export function appIconSvg(width: number): string {
  const side = 2 / width;
  const at = -side / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${at} ${at} ${side} ${side}"><rect x="${at}" y="${at}" width="${side}" height="${side}" fill="${brandHex["ink-950"]}"/>${markBody()}</svg>`;
}

/** The deep facets on a dark browser tab, where the logo's teal would sink. */
const tealOnDark = mixHex(brandHex["teal-700"], brandHex["turquoise-400"], 0.4);

/**
 * `src/app/icon.svg`: the mark alone, following the browser's colour scheme,
 * with a heavier ring so the eye survives at tab size. favicon.ico is made
 * from it (scripts/brand/favicon.mjs).
 * The file is a snapshot of this text: `npx vitest run src/lib/brand -u`.
 */
export function browserIconSvg(): string {
  const style = `.l{fill:${brandHex["turquoise-400"]}}.r{stroke:${brandHex["turquoise-400"]}}.d{fill:${brandHex["teal-700"]}}@media (prefers-color-scheme:dark){.d{fill:${tealOnDark}}}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.02 -1.02 2.04 2.04"><style>${style}</style>${markBody({ light: 'class="l"', dark: 'class="d"', ring: 'class="r"', ringWidth: 0.08 })}</svg>`;
}

/** An SVG as a data URI, the form `ImageResponse` accepts in an `<img>`. */
export const svgDataUri = (svg: string): string =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
