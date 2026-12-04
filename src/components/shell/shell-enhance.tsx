"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { useFullLayer } from "@/components/motion/full-bridge";
import { useLevel } from "@/components/motion/use-motion-level";

/** Past this scroll the bar turns solid (spec 0009, AC-9). */
const solidAfter = 48;
/** A scroll step smaller than this changes nothing (iOS bounce, trackpads). */
const step = 8;

const openDisclosures = (root: ParentNode) =>
  root.querySelectorAll<HTMLDetailsElement>("details[open]");

function closeAll(root: ParentNode) {
  for (const details of openDisclosures(root)) details.open = false;
}

/**
 * The header's behaviour, as one small island with no markup (spec 0009,
 * AC-4, AC-8, AC-9, AC-11). It writes only `data-scrolled`, `data-hidden`
 * and `data-header` on the header and the `open` state of its disclosures;
 * React never renders those, so the server HTML stays the source of truth.
 *
 * - States: solid after 48px. Past twice the header height, scrolling down
 *   hides the bar at `light` (and at `full` before the full layer loads), or
 *   turns it into the facet island once the full layer runs. Scrolling up
 *   brings the bar back. Never at `still`, while focus is inside, or while a
 *   door, the market menu or the sheet is open.
 * - The island expands back to the bar on scroll up, or when focus moves
 *   into the bar's own controls. A door chip expands it and opens that door;
 *   the menu button opens the sheet. (Expanding on pointer or focus entry
 *   into the island itself, as AC-11 first said, would make the chips
 *   impossible to press; see verify.md.)
 * - Disclosures: Escape closes the open one and returns focus to its
 *   summary; a click outside or a page change closes them; opening a door
 *   closes the other (for browsers without `<details name>`).
 */
export function ShellEnhance({ headerId }: { headerId: string }) {
  const level = useLevel();
  const full = useFullLayer();
  const pathname = usePathname();
  const island = full !== null;

  // Close every disclosure on a page change.
  useEffect(() => {
    const header = document.getElementById(headerId);
    if (header) closeAll(header);
  }, [headerId, pathname]);

  // The island's animation lives in the full layer; its cleanup restores
  // the bar when the level leaves full.
  useEffect(() => {
    const header = document.getElementById(headerId);
    if (!full || !header) return;
    return full.islandHeader(header);
  }, [full, headerId]);

  useEffect(() => {
    const header = document.getElementById(headerId);
    if (!header) return;

    let height = header.offsetHeight;
    const resize = new ResizeObserver(() => {
      height = header.querySelector(".site-header-bar")?.clientHeight ?? 0;
    });
    resize.observe(header);

    let last = Math.max(0, window.scrollY);
    let frame = 0;

    const pinned = () =>
      level === "still" ||
      header
        .querySelector(".site-header-bar")
        ?.contains(document.activeElement) ||
      openDisclosures(header).length > 0 ||
      document.documentElement.hasAttribute("data-sheet-open");

    const setCompact = (compact: boolean) => {
      const on = compact && !pinned();
      if (island) {
        header.removeAttribute("data-hidden");
        const next = on ? "island" : "bar";
        if (header.getAttribute("data-header") !== next) {
          header.setAttribute("data-header", next);
        }
      } else {
        header.toggleAttribute("data-hidden", on);
      }
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = Math.max(0, window.scrollY);
        header.toggleAttribute("data-scrolled", y >= solidAfter);
        const delta = y - last;
        if (Math.abs(delta) < step) return;
        setCompact(delta > 0 && y > height * 2);
        last = y;
      });
    };

    // The first state comes from where the page is, with no transition, so
    // a page restored deep in its scroll starts solid without a flash.
    header.style.transition = "none";
    header.toggleAttribute("data-scrolled", last >= solidAfter);
    setCompact(false);
    requestAnimationFrame(() => header.style.removeProperty("transition"));

    const expand = () => setCompact(false);

    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const chip = target?.closest<HTMLElement>("[data-island-door]");
      if (chip) {
        expand();
        const door = header.querySelector<HTMLDetailsElement>(
          `.site-header-bar [data-door="${chip.dataset.islandDoor}"] details`,
        );
        if (door) {
          door.open = true;
          door.querySelector("summary")?.focus();
        }
        return;
      }
      if (target?.closest("[data-island-menu]")) {
        header
          .querySelector<HTMLElement>("[data-site-menu] > details > summary")
          ?.click();
      }
    };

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
      expand();
      const name = details.getAttribute("name");
      if (!name) return;
      for (const other of header.querySelectorAll<HTMLDetailsElement>(
        `details[name="${name}"][open]`,
      )) {
        if (other !== details) other.open = false;
      }
    };

    const islandBox = header.querySelector(".site-island");
    const onBarFocus = (event: FocusEvent) => {
      if (!islandBox?.contains(event.target as Node)) expand();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("focusin", onBarFocus);
    header.addEventListener("click", onClick);
    header.addEventListener("toggle", onToggle, true);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      header.removeEventListener("focusin", onBarFocus);
      header.removeEventListener("click", onClick);
      header.removeEventListener("toggle", onToggle, true);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      header.removeAttribute("data-hidden");
    };
  }, [headerId, level, island]);

  return null;
}
