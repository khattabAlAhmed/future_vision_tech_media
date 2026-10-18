"use client";

import { usePathname } from "next/navigation";
import type { ReactNode, SyntheticEvent } from "react";

import { editions, type Edition } from "@/lib/i18n/editions";
import { editionPath, swapEdition } from "@/lib/i18n/paths";

const cookieMaxAge = 60 * 60 * 24 * 365;

interface EditionLinkProps {
  target: Edition;
  /** Market switch: go to the target home when this page has no version there. */
  checkAlternate?: boolean;
  /** Not found pages: always the target home, so server and browser agree. */
  toHome?: boolean;
  lang?: string;
  className?: string;
  children: ReactNode;
}

// The page's own hreflang links say which editions it exists on. Checked when
// the link is about to be used, since metadata may stream in after hydration.
function hasAlternate(target: Edition): boolean {
  const hreflang = editions[target].hreflang;
  return (
    document.querySelector(`link[rel="alternate"][hreflang="${hreflang}"]`) !==
    null
  );
}

// A plain <a>: switching edition changes <html lang dir>, so a full load.
export function EditionLink({
  target,
  checkAlternate = false,
  toHome = false,
  lang,
  className,
  children,
}: EditionLinkProps) {
  const pathname = usePathname();
  const href = toHome ? editionPath(target) : swapEdition(pathname, target);

  function prepare(event: SyntheticEvent<HTMLAnchorElement>) {
    if (toHome) return;
    event.currentTarget.href =
      checkAlternate && !hasAlternate(target)
        ? editionPath(target)
        : href + window.location.search + window.location.hash;
  }

  function remember(event: SyntheticEvent<HTMLAnchorElement>) {
    prepare(event);
    document.cookie = `fv_edition=${target}; Max-Age=${cookieMaxAge}; Path=/; SameSite=Lax; Secure`;
  }

  return (
    <a
      href={href}
      lang={lang}
      hrefLang={editions[target].hreflang}
      className={className}
      onPointerEnter={prepare}
      onFocus={prepare}
      onClick={remember}
      onAuxClick={remember}
    >
      {children}
    </a>
  );
}
