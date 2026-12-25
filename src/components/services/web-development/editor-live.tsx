"use client";

import { useId, useRef, type ReactNode } from "react";

import { FacetLayer } from "@/components/ui/facet-layer";
import { buttonStyles } from "@/components/ui/button-styles";
import { editions, type Locale } from "@/lib/i18n/editions";

import { headlineLimit } from "./page-state";
import { usePageActions, usePageState } from "./page-state-provider";
import { Swatches } from "./swatches";
import type { EditorWords } from "./words";

/**
 * The dashboard and the two small pages (AC-W5). A change waits as a draft
 * until Publish. Nothing is stored or sent.
 */
export function EditorLive({
  locales,
  words,
  children,
}: {
  /** The languages the service has its real words in. */
  locales: readonly Locale[];
  words: Omit<EditorWords, "title" | "text">;
  /** The small pages, written on the server. */
  children: ReactNode;
}) {
  const id = useId();
  const pages = useRef<HTMLDivElement>(null);
  const { draft, published, status } = usePageState();
  const { draftHeadline, draftGround, publish } = usePageActions();

  /** The amber line runs down both pages, again for each press. */
  const run = () => {
    const element = pages.current;
    if (!element) return;
    element.removeAttribute("data-run");
    void element.offsetWidth;
    element.setAttribute("data-run", "");
  };

  return (
    <div className="ws-desk">
      <form
        className="ws-controls web-cut"
        data-tone="light"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          publish();
          run();
        }}
      >
        {locales.map((locale) => (
          <div key={locale}>
            <label htmlFor={`${id}-${locale}`}>{words.headline[locale]}</label>
            <input
              id={`${id}-${locale}`}
              type="text"
              lang={locale}
              dir={editions[locale].dir}
              maxLength={headlineLimit}
              autoComplete="off"
              value={draft.headline[locale]}
              onChange={({ target }) => draftHeadline(locale, target.value)}
            />
          </div>
        ))}
        <div>
          <span aria-hidden="true">{words.ground}</span>
          <Swatches
            label={words.ground}
            names={words.grounds}
            value={draft.ground}
            onPick={draftGround}
          />
        </div>
        <button type="submit" className={buttonStyles({ size: "lg" })}>
          <FacetLayer />
          {words.publish}
        </button>
        <p role="status" data-status={status}>
          {words[status]}
        </p>
      </form>
      <div ref={pages} className="ws-pages" data-ground={published.ground}>
        {children}
      </div>
    </div>
  );
}
