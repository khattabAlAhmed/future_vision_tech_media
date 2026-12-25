"use client";

import type { ReactNode } from "react";

import type { Locale } from "@/lib/i18n/editions";

import { usePageActions, usePageState } from "./page-state-provider";

/**
 * The page's headline, wherever it shows. `children` is the server's own text:
 * it stays until the visitor writes another, so an editor in draft mode still
 * finds the marks in it (AC-W5).
 */
export function Headline({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const { published } = usePageState();
  const real = usePageActions().getServerSnapshot().published;
  const text = published.headline[locale];
  return text === real.headline[locale] ? children : text;
}
