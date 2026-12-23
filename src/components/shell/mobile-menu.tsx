"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";

import type { SheetDoor } from "./mobile-sheet";

// Loaded on the first press only, never in the initial bundle (AC-12).
const loadSheet = () => import("./mobile-sheet");
const MobileSheet = dynamic(() => loadSheet().then((m) => m.MobileSheet), {
  ssr: false,
});

/**
 * The menu wherever the full nav does not fit (spec 0009, AC-12). The server renders it as a
 * `<details>` (children) that works on its own without JavaScript. With
 * JavaScript, a press on its summary opens the sheet instead: the chunk loads
 * on the first press, and if it fails the `<details>` opens natively. The
 * `<details>` is never swapped out, so there is no hydration mismatch.
 */
export function MobileMenu({
  title,
  doors,
  extras,
  className,
  children,
  "data-site-menu": siteMenu,
}: {
  "data-site-menu"?: boolean;
  title: string;
  doors: SheetDoor[];
  /** The CTA and the switches, rendered by the server. */
  extras: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  // Open for one pathname only: a page change closes the sheet on its own.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);
  const [ready, setReady] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-sheet-open", open);
    return () => root.removeAttribute("data-sheet-open");
  }, [open]);

  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    const summary = (event.target as Element).closest("summary");
    const details = summary?.parentElement;
    if (
      !summary ||
      !(details instanceof HTMLDetailsElement) ||
      details.parentElement !== wrapper.current
    ) {
      return;
    }
    event.preventDefault();
    if (ready) {
      setOpen(true);
      return;
    }
    loadSheet().then(
      () => {
        setReady(true);
        setOpen(true);
      },
      () => {
        details.open = !details.open;
      },
    );
  };

  return (
    <div
      ref={wrapper}
      onClickCapture={onClickCapture}
      className={className}
      data-site-menu={siteMenu ? "" : undefined}
    >
      {children}
      {ready ? (
        <MobileSheet
          title={title}
          doors={doors}
          isOpen={open}
          onOpenChange={setOpen}
        >
          {extras}
        </MobileSheet>
      ) : null}
    </div>
  );
}
