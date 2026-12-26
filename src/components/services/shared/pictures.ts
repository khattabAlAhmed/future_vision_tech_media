// The pictures of the main service pages (spec 0023): how a page's own
// `pictures.ts` lists its files. A script under scripts/art/ makes them from
// that list, and each page's `pictures.test.ts` holds the files to it. Node
// runs the lists as they are, so they import each other with the `.ts`.

export interface PictureFile {
  src: string;
  width: number;
  height: number;
}

/** One picture as AVIF, with a WebP for browsers that cannot read AVIF. */
export interface Picture {
  avif: PictureFile;
  webp: PictureFile;
}

/** `pictureIn("web")("front", 1000, 1000)`: /art/web/front.avif and .webp. */
export const pictureIn =
  (folder: string) =>
  (name: string, width: number, height: number): Picture => ({
    avif: { src: `/art/${folder}/${name}.avif`, width, height },
    webp: { src: `/art/${folder}/${name}.webp`, width, height },
  });

/** The solid part of a picture: start, top, end and bottom, from 0 to 1. */
export type Box = readonly [number, number, number, number];
/** A point of a picture, from its left and its top, from 0 to 1. */
export type Point = readonly [number, number];
