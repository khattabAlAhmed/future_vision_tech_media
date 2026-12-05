import type { WorkItem } from "./work-card";

// The work filter's pure parts (spec 0013, AC-2), shared by the server
// listing and the client island.

export interface FilterOption {
  value: string;
  label: string;
}

/** What the filter matches on, per listed case study. */
export interface FilterItem {
  slug: string;
  sides: readonly string[];
  sectors: readonly string[];
}

export interface WorkFilterText {
  label: string;
  all: string;
  sideLabel: string;
  sectorLabel: string;
  /** Pre-rendered count lines, by count (0 to the list's length). */
  counts: readonly string[];
  showAll: string;
}

export interface Choice {
  side: string | null;
  sector: string | null;
}

/** Filter options from the content: only sides and sectors that have work. */
export function filterOptions(
  items: readonly Pick<WorkItem, "sides" | "sectors">[],
  sideLabels: Record<"built" | "seen", string>,
): { sides: FilterOption[]; sectors: FilterOption[] } {
  const sides = (["built", "seen"] as const)
    .filter((side) => items.some((item) => item.sides.includes(side)))
    .map((side) => ({ value: side, label: sideLabels[side] }));
  const sectors = new Map<string, string>();
  for (const item of items) {
    for (const sector of item.sectors) sectors.set(sector.slug, sector.title);
  }
  return {
    sides,
    sectors: [...sectors].map(([value, label]) => ({ value, label })),
  };
}

/** The choice in a query string, ignoring values the page does not offer. */
export function parseChoice(
  search: string,
  sides: readonly FilterOption[],
  sectors: readonly FilterOption[],
): Choice {
  const params = new URLSearchParams(search);
  const side = params.get("side");
  const sector = params.get("sector");
  return {
    side: sides.some((option) => option.value === side) ? side : null,
    sector: sectors.some((option) => option.value === sector) ? sector : null,
  };
}

/** The query string for a choice: `?side=built&sector=health`, or `""`. */
export function choiceQuery(choice: Choice): string {
  const params = new URLSearchParams();
  if (choice.side) params.set("side", choice.side);
  if (choice.sector) params.set("sector", choice.sector);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export const matches = (item: FilterItem, choice: Choice): boolean =>
  (!choice.side || item.sides.includes(choice.side)) &&
  (!choice.sector || item.sectors.includes(choice.sector));
