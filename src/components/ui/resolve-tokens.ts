import { colorTokens } from "@/lib/cn";

// Reads the tone variables out of globals.css and resolves each semantic
// token to the hex it has in one block (spec 0004, AC-4). Pure: it takes the
// CSS as a string, so tests can pass a fixture and the real file stays the
// one source of the values.

/**
 * World colors (spec 0019, AC-4): not Tailwind utilities, but text and lines
 * drawn with them still need contrast, so they resolve like the rest.
 */
export const worldColorTokens = [
  "drawing-line",
  "drawing-face",
  "drawing-label",
  "art-line",
  "art-note",
  "iris-ring",
  "letterbox",
  "icon-accent",
] as const;

const resolvedTokens = [...colorTokens, ...worldColorTokens] as const;

export type ColorToken = (typeof resolvedTokens)[number];

export const tokenBlocks = [
  "dark",
  "light",
  "seen-dark",
  "seen-light",
  "world-seen-dark",
  "world-seen-light",
  "dark-more",
  "light-more",
] as const;
export type TokenBlock = (typeof tokenBlocks)[number];

interface RuleMatch {
  selector: string;
  media?: string;
}

const light = '[data-tone="light"]';
const seen = '[data-door="seen"]';
const more = "(prefers-contrast: more)";
const seenWorld = 'main[data-world="seen"]';
const seenWorldLight = `${seenWorld} ${light}`;

// The rules that apply to an element in each block, in cascade order.
const blockRules: Record<TokenBlock, RuleMatch[]> = {
  dark: [{ selector: ":root" }],
  light: [{ selector: ":root" }, { selector: light }],
  "seen-dark": [{ selector: ":root" }, { selector: seen }],
  "seen-light": [
    { selector: ":root" },
    { selector: light },
    { selector: seen },
    { selector: `${light}${seen}` },
  ],
  "world-seen-dark": [
    { selector: ":root" },
    { selector: seenWorld },
    { selector: seen },
  ],
  "world-seen-light": [
    { selector: ":root" },
    { selector: light },
    { selector: seenWorld },
    { selector: seenWorldLight },
    { selector: seen },
    { selector: `${light}${seen}` },
  ],
  "dark-more": [{ selector: ":root" }, { selector: ":root", media: more }],
  "light-more": [
    { selector: ":root" },
    { selector: light },
    { selector: ":root", media: more },
    { selector: light, media: more },
  ],
};

interface Rule {
  prelude: string;
  parents: string[];
  declarations: [string, string][];
}

function parseRules(css: string): Rule[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules: Rule[] = [];
  const stack: Rule[] = [];
  let buffer = "";

  const addDeclaration = (text: string) => {
    const current = stack.at(-1);
    const colon = text.indexOf(":");
    if (!current || colon === -1) return;
    const name = text.slice(0, colon).trim();
    if (name.startsWith("--")) {
      current.declarations.push([name, text.slice(colon + 1).trim()]);
    }
  };

  for (const char of source) {
    if (char === "{") {
      const rule: Rule = {
        prelude: buffer.trim(),
        parents: stack.map((frame) => frame.prelude),
        declarations: [],
      };
      stack.push(rule);
      rules.push(rule);
      buffer = "";
    } else if (char === ";") {
      addDeclaration(buffer);
      buffer = "";
    } else if (char === "}") {
      addDeclaration(buffer);
      stack.pop();
      buffer = "";
    } else {
      buffer += char;
    }
  }
  return rules;
}

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

function matches(rule: Rule, match: RuleMatch): boolean {
  const selectors = rule.prelude.split(",").map(normalize);
  if (!selectors.includes(match.selector)) return false;
  const media = rule.parents.filter((parent) => parent.startsWith("@media"));
  return match.media
    ? media.some((parent) => normalize(parent) === `@media ${match.media}`)
    : media.length === 0;
}

function resolveValue(
  value: string,
  scope: Map<string, string>,
  theme: Map<string, string>,
  depth = 0,
): string | null {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toUpperCase();
  const reference = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value);
  if (!reference?.[1] || depth > 10) return null;
  const next = scope.get(reference[1]) ?? theme.get(reference[1]);
  return next === undefined
    ? null
    : resolveValue(next, scope, theme, depth + 1);
}

/**
 * Every semantic color token as hex in one block, from globals.css text.
 * `overrides` replace tone variables on :root first (for example the
 * alternate accent), as if that line of globals.css were changed.
 */
export function resolveTokens(
  css: string,
  block: TokenBlock,
  overrides: Record<string, string> = {},
): Record<ColorToken, string> {
  const rules = parseRules(css);

  const theme = new Map<string, string>();
  for (const rule of rules) {
    if (!rule.prelude.startsWith("@theme")) continue;
    for (const [name, value] of rule.declarations) theme.set(name, value);
  }

  const scope = new Map<string, string>();
  blockRules[block].forEach((match, index) => {
    for (const rule of rules) {
      if (!matches(rule, match)) continue;
      for (const [name, value] of rule.declarations) scope.set(name, value);
    }
    if (index === 0) {
      for (const [name, value] of Object.entries(overrides)) {
        scope.set(name, value);
      }
    }
  });

  const entries = resolvedTokens.map((token) => {
    const raw = scope.get(`--${token}`);
    const hex = raw === undefined ? null : resolveValue(raw, scope, theme);
    if (!hex) {
      throw new Error(`Token --${token} has no hex value in block ${block}.`);
    }
    return [token, hex] as const;
  });
  return Object.fromEntries(entries) as Record<ColorToken, string>;
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
}

/** WCAG 2.x contrast ratio between two hex colors (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (high + 0.05) / (low + 0.05);
}
