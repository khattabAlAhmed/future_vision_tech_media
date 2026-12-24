// The service glyph names (spec 0019.2, AC-G2, AC-G4), by door, with the
// plain titles the Studio shows. Shared by the schema and the site, so the
// stored value, the icon and the picture never disagree.

export const builtServiceGlyphs = [
  { value: "web", title: "Website" },
  { value: "mobile", title: "Mobile app" },
  { value: "store", title: "Online store" },
  { value: "design", title: "Interface design" },
  { value: "agent", title: "AI agent" },
  { value: "system", title: "Business system" },
  { value: "integration", title: "Integration" },
  { value: "seo", title: "Search visibility" },
  { value: "hosting", title: "Hosting" },
  { value: "support", title: "Support" },
] as const;

export const seenServiceGlyphs = [
  { value: "identity", title: "Brand identity" },
  { value: "film", title: "Film" },
  { value: "motion", title: "Motion graphics" },
  { value: "social", title: "Social content" },
  { value: "ads", title: "Ads" },
  { value: "writing", title: "Writing" },
] as const;

export type BuiltServiceGlyph = (typeof builtServiceGlyphs)[number]["value"];
export type SeenServiceGlyph = (typeof seenServiceGlyphs)[number]["value"];
export type ServiceGlyph = BuiltServiceGlyph | SeenServiceGlyph;

/** The glyph names a service of this door may use. */
export function serviceGlyphsFor(side: "built" | "seen"): readonly string[] {
  return (side === "built" ? builtServiceGlyphs : seenServiceGlyphs).map(
    (glyph) => glyph.value,
  );
}

const serviceGlyphs = new Set<string>([
  ...serviceGlyphsFor("built"),
  ...serviceGlyphsFor("seen"),
]);

/** Whether a stored name is one of the service glyphs, of either door. */
export const isServiceGlyph = (
  name: string | null | undefined,
): name is ServiceGlyph => Boolean(name && serviceGlyphs.has(name));

/** The three Built layers, in their fixed order (spec 0019.1, AC-D3). */
export const builtLayers = ["interfaces", "logic", "ground"] as const;
export type BuiltLayer = (typeof builtLayers)[number];
