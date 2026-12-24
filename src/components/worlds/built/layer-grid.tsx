import Link from "next/link";

import type { Locale } from "@/lib/i18n/editions";
import { dictionaryFor } from "@/lib/i18n/dictionary";

import { ServiceGlyph } from "@/components/brand/icons/brand-icon";
import { ServiceScene } from "@/components/brand/scenes/service-scene";
import type { LayerRow } from "../indexes";
import type { WorldService } from "../types";

/**
 * The Built system (spec 0019.1, AC-D3): one row per layer, its services as
 * cells joined by 1px lines, each one link to the service page.
 */
export function LayerGrid({
  rows,
  locale,
  hrefFor,
  headingLevel = 3,
}: {
  rows: LayerRow<WorldService>[];
  locale: Locale;
  hrefFor: (slug: string) => string;
  headingLevel?: 3 | 4;
}) {
  const { ui, art } = dictionaryFor(locale);
  const LayerHeading = headingLevel === 3 ? "h3" : "h4";
  const CellHeading = headingLevel === 3 ? "h4" : "h5";
  return (
    <div className="flex flex-col gap-10">
      {rows.map(({ layer, services }) => (
        <div
          key={layer}
          className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-x-fit-lg-8 lg:gap-y-8"
        >
          <LayerHeading className="text-small font-semibold text-ink lg:col-span-3">
            {ui.worlds.layers[layer].name}
            <span className="block font-normal text-ink-muted">
              {ui.worlds.layers[layer].line}
            </span>
          </LayerHeading>
          {/* The lines belong to the cells, so a row that is not full leaves
              open page beside it, never a filled block. */}
          <ul className="grid grid-cols-1 gap-px p-px sm:grid-cols-2 lg:col-span-9 xl:grid-cols-3">
            {services.map(({ item, index }) => (
              <li
                key={item.slug}
                className="bg-surface outline outline-line-subtle"
              >
                <Link
                  href={hrefFor(item.slug)}
                  className="group flex h-full min-h-11 flex-col gap-3 p-5 outline-offset-[-2px] transition-colors duration-(--door-duration-base) ease-(--door-ease) hover:bg-surface-raised"
                >
                  <span className="flex items-center justify-between gap-3 text-(--drawing-label)">
                    <span className="label-mono text-caption" dir="ltr">
                      {index}
                    </span>
                    <ServiceGlyph glyph={item.glyph} side="built" />
                  </span>
                  {/* Grid cards never show an image, so each shows its scene,
                      as wide as the card (spec 0021.1, AC-R6). */}
                  <ServiceScene
                    glyph={item.glyph}
                    words={art}
                    rendering="drawn"
                    crop
                    deferred
                    sizes="(min-width: 80rem) 18rem, (min-width: 40rem) 45vw, 90vw"
                  />
                  <CellHeading className="text-heading-4 font-semibold text-ink underline-offset-4 group-hover:underline">
                    {item.title}
                  </CellHeading>
                  {item.summary ? (
                    <span className="text-small text-ink-muted">
                      {item.summary}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
