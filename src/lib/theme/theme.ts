// The visitor's color theme (spec 0011). Dark is the brand and the default
// for every first visit; a visitor can switch to light, saved in the
// `fv_theme` cookie for a year. The server never reads it: the blocking head
// script sets `data-theme` on <html> before the first paint, so every page
// stays prerendered and nothing flashes.

export type Theme = "dark" | "light";

export const themeCookie = "fv_theme";

/** One year, like the motion choice. */
export const themeCookieMaxAge = 60 * 60 * 24 * 365;

/** The browser chrome color per theme (the `theme-color` meta). */
export const themeColors: Record<Theme, string> = {
  dark: "#0E1F21",
  light: "#F5F3EF",
};

/** The saved theme from a `document.cookie` string; dark when none or unknown. */
export function readTheme(cookie: string): Theme {
  const match = /(?:^|;\s*)fv_theme=(dark|light)(?:;|$)/.exec(cookie);
  return match?.[1] === "light" ? "light" : "dark";
}

const source = (fn: (...args: never[]) => unknown) =>
  String(fn).replace(/\s+/g, " ");

/**
 * Sets `data-theme="light"` on <html> before the first paint when the visitor
 * chose light. Dark needs no attribute: it is what `:root` already holds.
 * Static text: no visitor input is ever written into it.
 */
export const themeHeadScript = `(function(){try{if((${source(readTheme)})(document.cookie)==="light"){document.documentElement.setAttribute("data-theme","light");var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","${themeColors.light}")}}catch(e){}})()`;
