import { readFileSync } from "node:fs";

// Test helper: the seed documents as the dataset holds them after
// `npm run seed`. The importer turns each `_sanityAsset` into an uploaded
// asset reference, so this does the same with one shared placeholder id.

export type SeedDocument = Record<string, unknown> & {
  _id: string;
  _type: string;
};

export const placeholderAssetRef = "image-placeholder-1x1-png";

function uploadAssets(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(uploadAssets);
  if (typeof value !== "object" || value === null) return value;
  const entries = Object.entries(value).flatMap(([key, child]) =>
    key === "_sanityAsset"
      ? [["asset", { _type: "reference", _ref: placeholderAssetRef }]]
      : [[key, uploadAssets(child)]],
  );
  return Object.fromEntries(entries);
}

export function loadSeed(): SeedDocument[] {
  const text = readFileSync(new URL("./seed.ndjson", import.meta.url), "utf8");
  return text
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => uploadAssets(JSON.parse(line)) as SeedDocument);
}
