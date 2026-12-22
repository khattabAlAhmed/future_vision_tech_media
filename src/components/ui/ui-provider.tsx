"use client";

import { useRouter } from "next/navigation";
import { createContext, use, type ReactNode } from "react";
import { I18nProvider, RouterProvider } from "react-aria-components";

import type { Dictionary } from "@/lib/i18n/dictionary";
import type { NumberLocale } from "@/lib/i18n/format";

/** The dictionary strings client components need (they cannot read it). */
export type UiText = Pick<
  Dictionary["ui"],
  "close" | "required" | "menu" | "errorPage"
>;

const UiTextContext = createContext<UiText | null>(null);

/** UI text in the page's language, from the nearest UiProvider. */
export function useUiText(): UiText {
  const text = use(UiTextContext);
  if (!text) throw new Error("useUiText needs a <UiProvider> above it.");
  return text;
}

/**
 * Gives React Aria the page's locale (direction and Latin digits) and lets
 * its links navigate on the client like next/link. Mounted once in the
 * edition layout; server children stay server components.
 */
export function UiProvider({
  locale,
  text,
  children,
}: {
  locale: NumberLocale;
  text: UiText;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <I18nProvider locale={locale}>
      <RouterProvider navigate={router.push}>
        <UiTextContext value={text}>{children}</UiTextContext>
      </RouterProvider>
    </I18nProvider>
  );
}
