// The shape of a rendered picture's entry, and its addresses (spec 0021). It
// names no picture, so a client component may import it: the whole manifest
// stays behind `rendered-art.ts`, on the server.

export type ArtTheme = "dark" | "light";

export const artThemes = [
  "dark",
  "light",
] as const satisfies readonly ArtTheme[];

export interface ArtFile {
  file: string;
  width: number;
  height: number;
  bytes: number;
}

/** What a page needs to show a picture in one theme. */
export interface ArtPictures {
  avif: readonly ArtFile[];
  webp: ArtFile;
}

/** Where the browser finds a picture. */
export const artUrl = (picture: ArtFile): string => `/art/r/${picture.file}`;

export const artSrcSet = (pictures: readonly ArtFile[]): string =>
  pictures.map((picture) => `${artUrl(picture)} ${picture.width}w`).join(", ");
