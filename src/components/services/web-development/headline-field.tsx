"use client";

import { useState } from "react";

import type { Locale } from "@/lib/i18n/editions";

import { headlineLimit } from "./page-state";
import { usePageActions, usePageState } from "./page-state-provider";
import { Swatches } from "./swatches";
import type { GroundNames } from "./words";

/**
 * The headline in the stage's dashboard layer: every key shows at once in
 * every layer. The field keeps what is typed while it has the focus, as an
 * empty one gives the page its last headline back.
 */
export function HeadlineField({ id, locale }: { id: string; locale: Locale }) {
  const { published } = usePageState();
  const { setHeadline } = usePageActions();
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <input
      id={id}
      type="text"
      className="ws-box font-display font-bold"
      maxLength={headlineLimit}
      autoComplete="off"
      value={typed ?? published.headline[locale]}
      onChange={({ target }) => {
        setTyped(target.value);
        setHeadline(locale, target.value);
      }}
      onBlur={() => setTyped(null)}
    />
  );
}

/** The grounds in the same layer: a press shows at once. */
export function GroundField({
  label,
  names,
}: {
  label: string;
  names: GroundNames;
}) {
  const { published } = usePageState();
  const { setGround } = usePageActions();
  return (
    <Swatches
      label={label}
      names={names}
      value={published.ground}
      onPick={setGround}
    />
  );
}
