import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { brandHex } from "@/lib/brand/colors";
import { markBody, svgDataUri } from "@/lib/brand/mark-svg";
import { renderedPieces } from "@/lib/brand/rendered-art";

import type { ShareKind } from "./share-art";
import { shareImageSize } from "./share-image";

// The pictures on the art share images (spec 0021.1, AC-R14): each door's
// rendered emblem, and the plain mark on the default one. `dir` only picks
// the side the art stands on; nothing is ever mirrored.

const { width: W, height: H } = shareImageSize;

/** The mark at 560 px, on the far side from where the words start. */
export function shareMark(dir: "rtl" | "ltr"): string {
  const x = dir === "rtl" ? 355 : W - 355;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${brandHex["ink-950"]}"/><g transform="translate(${x} ${H / 2}) scale(280)">${markBody()}</g></svg>`;
}

/**
 * Where an emblem's copy is, made by `npm run art:export` because the image
 * generator cannot read AVIF. next.config.ts traces the folder into the
 * deployed function.
 */
export function shareEmblemPath(
  kind: Exclude<ShareKind, "default">,
  dir: "rtl" | "ltr",
): string {
  const copy = renderedPieces[`${kind}-emblem`].share?.[dir];
  if (!copy) throw new Error(`The ${kind} emblem has no share copy`);
  return join(process.cwd(), "src/assets/art", copy.file);
}

/** The whole 1200 by 630 picture without its words, as a data URI. */
export async function sharePicture(
  kind: ShareKind,
  dir: "rtl" | "ltr",
): Promise<string> {
  if (kind === "default") return svgDataUri(shareMark(dir));
  const file = await readFile(shareEmblemPath(kind, dir));
  return `data:image/jpeg;base64,${file.toString("base64")}`;
}
