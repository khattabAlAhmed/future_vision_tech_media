"use client";

import type { MouseEvent } from "react";

import { cn } from "@/lib/cn";
import {
  themeColors,
  themeCookie,
  themeCookieMaxAge,
  type Theme,
} from "@/lib/theme/theme";

import { SpriteIcon } from "./sprite";

export interface ThemeToggleText {
  toLight: string;
  toDark: string;
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "light") root.setAttribute("data-theme", "light");
  else root.removeAttribute("data-theme");
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", themeColors[theme]);
}

/**
 * The dark and light switch (spec 0011). No React state: the head script
 * already set `data-theme` before the first paint, and CSS shows the right
 * icon and name from it, so the server HTML is final and never mismatches.
 * A press flips the attribute, saves `fv_theme` for a year, and (unless the
 * motion level is still) reveals the new theme in a circle from the button.
 */
export function ThemeToggle({
  text,
  showLabel = false,
  className,
}: {
  text: ThemeToggleText;
  /** Shows the action as visible text beside the icon (menus, the footer). */
  showLabel?: boolean;
  className?: string;
}) {
  const onPress = (event: MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    const next: Theme =
      root.getAttribute("data-theme") === "light" ? "dark" : "light";
    document.cookie = `${themeCookie}=${next}; path=/; max-age=${themeCookieMaxAge}; samesite=lax`;

    const still = root.getAttribute("data-motion") === "still";
    if (still || typeof document.startViewTransition !== "function") {
      applyTheme(next);
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    root.style.setProperty("--theme-x", `${x}px`);
    root.style.setProperty("--theme-y", `${y}px`);
    root.setAttribute("data-theme-switch", "");
    const transition = document.startViewTransition(() => applyTheme(next));
    void transition.finished.finally(() => {
      root.removeAttribute("data-theme-switch");
      root.style.removeProperty("--theme-x");
      root.style.removeProperty("--theme-y");
    });
  };

  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        "theme-toggle",
        showLabel && "justify-start px-0",
        className,
      )}
    >
      <span className="contents theme-light:hidden">
        <SpriteIcon name="sun" size="md" />
        <span className={showLabel ? undefined : "sr-only"}>
          {text.toLight}
        </span>
      </span>
      <span className="hidden theme-light:contents">
        <SpriteIcon name="moon" size="md" />
        <span className={showLabel ? undefined : "sr-only"}>{text.toDark}</span>
      </span>
    </button>
  );
}
