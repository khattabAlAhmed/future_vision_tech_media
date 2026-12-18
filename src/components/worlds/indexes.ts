import { builtLayers, type BuiltLayer } from "@/lib/brand/glyph-names";

// Indexes are derived from order, never stored (spec 0019, key invariants):
// reordering in the Studio renumbers every page at once. Latin digits in
// both languages, two digits.

/** 1 → "01". */
export const twoDigits = (position: number): string =>
  String(position).padStart(2, "0");

export const isBuiltLayer = (value: unknown): value is BuiltLayer =>
  typeof value === "string" &&
  (builtLayers as readonly string[]).includes(value);

export interface Indexed<T> {
  item: T;
  /** "S-01", counted across the layers in layer order. */
  index: string;
}

export interface LayerRow<T> {
  layer: BuiltLayer;
  services: Indexed<T>[];
}

/**
 * The Built system (spec 0019.1, AC-D3): the services grouped by layer in
 * the fixed order Interfaces, Logic, Ground, keeping edition order inside a
 * layer, numbered S-01 onward across the layers. A layer with no services
 * is left out; a service with no layer is in no row and takes no number.
 */
export function builtSystem<T extends { layer?: string | null }>(
  services: readonly T[],
): LayerRow<T>[] {
  let position = 0;
  return builtLayers.flatMap((layer) => {
    const inLayer = services.filter((service) => service.layer === layer);
    if (inLayer.length === 0) return [];
    return [
      {
        layer,
        services: inLayer.map((item) => ({
          item,
          index: `S-${twoDigits(++position)}`,
        })),
      },
    ];
  });
}

/** The "S-0n" of one service among its door's services, or null. */
export function builtIndexOf<T extends { slug: string; layer?: string | null }>(
  services: readonly T[],
  slug: string,
): string | null {
  for (const row of builtSystem(services)) {
    const found = row.services.find((entry) => entry.item.slug === slug);
    if (found) return found.index;
  }
  return null;
}

/** The two digit chapter number of a Seen service (edition order), or null. */
export function chapterOf<T extends { slug: string }>(
  services: readonly T[],
  slug: string,
): string | null {
  const position = services.findIndex((service) => service.slug === slug);
  return position === -1 ? null : twoDigits(position + 1);
}

/**
 * Other services of the same door for a service page (AC-D12, AC-D15): up
 * to `limit`, the same layer first when one is given, then edition order.
 */
export function otherServices<
  T extends { slug: string; layer?: string | null },
>(services: readonly T[], slug: string, layer: string | null, limit = 4): T[] {
  const others = services.filter((service) => service.slug !== slug);
  const same = layer ? others.filter((s) => s.layer === layer) : [];
  const rest = others.filter((s) => !same.includes(s));
  return [...same, ...rest].slice(0, limit);
}

/** Desktop columns for door steps (AC-D4): 2 to 4 in one row, 5 as 3 + 2, 6 as 3 + 3. */
export const stepColumns = (count: number): 2 | 3 | 4 =>
  count <= 2 ? 2 : count === 4 ? 4 : 3;
