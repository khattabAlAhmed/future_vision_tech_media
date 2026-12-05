"use client";

import { useEffect, useSyncExternalStore, type MouseEvent } from "react";

import { cn } from "@/lib/cn";

import {
  choiceQuery,
  matches,
  parseChoice,
  type Choice,
  type FilterItem,
  type FilterOption,
  type WorkFilterText,
} from "./work-filter-logic";

// The URL query as an external store: `replaceState` does not fire an event,
// so the filter announces its own changes.
const changeEvent = "fv:work-filter";
const subscribe = (notify: () => void) => {
  window.addEventListener(changeEvent, notify);
  window.addEventListener("popstate", notify);
  return () => {
    window.removeEventListener(changeEvent, notify);
    window.removeEventListener("popstate", notify);
  };
};
const readSearch = () => window.location.search;
const serverSearch = () => "";

/**
 * The work filter (spec 0013, AC-2): a client island over the prerendered
 * list. It reads `?side=` and `?sector=`, hides the items that do not match
 * (the `hidden` attribute on `[data-work-item]`, which React never renders),
 * shows the empty line when nothing matches, and writes the URL with
 * `replaceState`. The server never reads the query, so the page stays
 * prerendered; without JavaScript the controls are hidden (a `<noscript>`
 * style in the listing) and the whole list shows.
 */
export function WorkFilter({
  listId,
  items,
  sides,
  sectors,
  text,
}: {
  listId: string;
  items: readonly FilterItem[];
  sides: readonly FilterOption[];
  sectors: readonly FilterOption[];
  text: WorkFilterText;
}) {
  const search = useSyncExternalStore(subscribe, readSearch, serverSearch);
  const choice = parseChoice(search, sides, sectors);
  const shown = new Set(
    items.filter((item) => matches(item, choice)).map((item) => item.slug),
  );
  const filtered = choice.side !== null || choice.sector !== null;

  // Side effect on server rendered nodes React does not own the state of.
  useEffect(() => {
    const list = document.getElementById(listId);
    if (!list) return;
    for (const node of list.querySelectorAll<HTMLElement>("[data-work-item]")) {
      node.hidden = !shown.has(node.dataset.workItem ?? "");
    }
    const empty =
      list.parentElement?.querySelector<HTMLElement>("[data-work-empty]");
    if (empty) empty.hidden = shown.size > 0;
  });

  const choose = (next: Choice) => (event: MouseEvent) => {
    event.preventDefault();
    const url = new URL(window.location.href);
    url.search = choiceQuery(next);
    window.history.replaceState(window.history.state, "", url);
    window.dispatchEvent(new Event(changeEvent));
  };

  const group = (
    label: string,
    key: keyof Choice,
    options: readonly FilterOption[],
  ) =>
    options.length > 1 ? (
      <div className="flex flex-wrap items-center gap-2">
        <span className="me-2 min-w-16 text-caption text-ink-muted">
          {label}
        </span>
        {[{ value: null, label: text.all }, ...options].map((option) => {
          const active = choice[key] === option.value;
          const next = { ...choice, [key]: option.value };
          return (
            <a
              key={option.value ?? "all"}
              href={choiceQuery(next) || "?"}
              onClick={choose(next)}
              aria-current={active ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-4 text-small transition-colors duration-200",
                active
                  ? "border-highlight bg-highlight font-semibold text-surface"
                  : "border-line text-ink hover:border-highlight",
              )}
            >
              {option.label}
            </a>
          );
        })}
      </div>
    ) : null;

  return (
    <div
      role="group"
      aria-label={text.label}
      data-work-filter=""
      className="flex flex-col gap-3"
    >
      {group(text.sideLabel, "side", sides)}
      {group(text.sectorLabel, "sector", sectors)}
      <div className="flex min-h-11 flex-wrap items-center gap-4">
        <p role="status" className="text-small text-ink-muted">
          {filtered ? (text.counts[shown.size] ?? "") : ""}
        </p>
        {filtered ? (
          <a
            href="?"
            onClick={choose({ side: null, sector: null })}
            className="inline-flex min-h-11 items-center text-small font-semibold text-link underline underline-offset-[0.2em]"
          >
            {text.showAll}
          </a>
        ) : null}
      </div>
    </div>
  );
}
