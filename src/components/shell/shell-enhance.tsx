"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { useLevel } from "@/components/motion/use-motion-level";

/** Past this scroll the bar turns solid (spec 0009, AC-9). */
const solidAfter = 48;
/** A scroll step smaller than this changes nothing (iOS bounce, trackpads). */
const step = 8;

const openDisclosures = (root: ParentNode) =>
  root.querySelectorAll<HTMLDetailsElement>("details[open]");

function closeAll(root: ParentNode, except?: Element) {
  for (const details of openDisclosures(root)) {
    if (details !== except && !details.contains(except ?? null)) {
      details.open = false;
    }
  }
}

/**
 * The header's behaviour, as one small island with no markup (spec 0009,
 * AC-4, AC-8, AC-9). It writes only `data-scrolled` and `data-hidden` on the
 * header and the `open` state of its disclosures; React never renders those,
 * so the server HTML stays the source of truth.
 *
 * - States: solid after 48px; at `light` (and `full` until the island ships)
 *   hidden on scroll down past twice the header height and shown on scroll
 *   up. Never hidden at `still`, while focus is inside, or while a door, the
 *   market menu or the menu is open.
 * - Disclosures: Escape closes the open one and returns focus to its
 *   summary; a click outside or a page change closes them; opening a door
 *   closes the other (for browsers without `<details name>`).
 */
export function ShellEnhance({ headerId }: { headerId: string }) {
  const level = useLevel();
  const pathname = usePathname();

  // Close every disclosure on a page change.
  useEffect(() => {
    const header = document.getElementById(headerId);
    if (header) closeAll(header);
  }, [headerId, pathname]);

  useEffect(() => {
    const header = document.getElementById(headerId);
    if (!header) return;

    let height = header.offsetHeight;
    const resize = new ResizeObserver(() => {
      height = header.offsetHeight;
    });
    resize.observe(header);

    let last = Math.max(0, window.scrollY);
    let frame = 0;

    const pinned = () =>
      level === "still" ||
      header.contains(document.activeElement) ||
      openDisclosures(header).length > 0 ||
      document.documentElement.hasAttribute("data-sheet-open");

    const apply = (y: number, hidden: boolean) => {
      header.toggleAttribute("data-scrolled", y >= solidAfter);
      header.toggleAttribute("data-hidden", hidden && !pinned());
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = Math.max(0, window.scrollY);
        const delta = y - last;
        if (Math.abs(delta) < step) {
          header.toggleAttribute("data-scrolled", y >= solidAfter);
          return;
        }
        const hidden = delta > 0 ? y > height * 2 : false;
        apply(y, hidden);
        last = y;
      });
    };

    // The first state comes from where the page is, with no transition, so
    // a page restored deep in its scroll starts solid without a flash.
    header.style.transition = "none";
    apply(last, false);
    requestAnimationFrame(() => header.style.removeProperty("transition"));

    const onFocusIn = () => header.removeAttribute("data-hidden");

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const open = [...openDisclosures(header)].at(-1);
      if (!open) return;
      open.open = false;
      open.querySelector("summary")?.focus();
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target instanceof Node ? event.target : null;
      for (const details of openDisclosures(header)) {
        if (!target || !details.contains(target)) details.open = false;
      }
    };

    const onToggle = (event: Event) => {
      const details = event.target;
      if (!(details instanceof HTMLDetailsElement) || !details.open) return;
      header.removeAttribute("data-hidden");
      const name = details.getAttribute("name");
      if (!name) return;
      for (const other of header.querySelectorAll<HTMLDetailsElement>(
        `details[name="${name}"][open]`,
      )) {
        if (other !== details) other.open = false;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("focusin", onFocusIn);
    header.addEventListener("toggle", onToggle, true);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      header.removeEventListener("focusin", onFocusIn);
      header.removeEventListener("toggle", onToggle, true);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      header.removeAttribute("data-hidden");
    };
  }, [headerId, level]);

  return null;
}
