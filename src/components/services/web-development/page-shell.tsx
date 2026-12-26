"use client";

import type { ReactNode } from "react";

import type { Locale } from "@/lib/i18n/editions";

import { PageStateProvider } from "./page-state-provider";

import "../shared/base.css";
import "../shared/answers.css";
import "./base.css";
import "./stage.css";
import "./why.css";
import "./answers.css";

/** Loads the page's styles in one place, in order, and holds what it changed. */
export function PageShell({
  titles,
  children,
}: {
  titles: Readonly<Record<Locale, string>>;
  children: ReactNode;
}) {
  return (
    <PageStateProvider titles={titles}>
      <div className="web-page">{children}</div>
    </PageStateProvider>
  );
}
