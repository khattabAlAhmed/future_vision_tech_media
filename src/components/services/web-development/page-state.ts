import type { Locale } from "@/lib/i18n/editions";

// What the visitor changed on this page (spec 0023.1, AC-W5): the headline in
// both languages and the picture's ground, as a draft and as published. The
// stage and the editor share it. Nothing here is sent or saved. The React side
// is in page-state-provider.tsx.

/** The picture's ground: teal, ink, amber. The words hold their names. */
export const grounds = [0, 1, 2] as const;
export type Ground = (typeof grounds)[number];

/** So a headline always fits the stage. Also the fields' `maxLength`. */
export const headlineLimit = 34;

export interface PageVersion {
  headline: Readonly<Record<Locale, string>>;
  ground: Ground;
}

export interface PageSnapshot {
  published: PageVersion;
  /** Exactly what the editor's fields hold, blank or not. */
  draft: PageVersion;
  /** Publishing now would change something. */
  isDirty: boolean;
  /** The key of the editor's status line in the words. */
  status: "draft" | "done" | "clean";
}

export interface PageState {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => PageSnapshot;
  /** The page as the server wrote it, for hydration. */
  getServerSnapshot: () => PageSnapshot;
  /** The editor's fields and swatches: they wait for `publish`. */
  draftHeadline: (locale: Locale, text: string) => void;
  draftGround: (ground: Ground) => void;
  publish: () => void;
  /** The stage's dashboard layer: it shows at once, in every layer. */
  setHeadline: (locale: Locale, text: string) => void;
  setGround: (ground: Ground) => void;
  /** Back to the real text. */
  reset: () => void;
}

/** By letters, so a cut never leaves half of one. */
const fit = (text: string) => [...text].slice(0, headlineLimit).join("");

const snapshotOf = (
  published: PageVersion,
  draft: PageVersion,
  done = false,
): PageSnapshot => {
  const changes = (locale: Locale) => {
    const text = draft.headline[locale].trim();
    return text !== "" && text !== published.headline[locale];
  };
  const isDirty =
    changes("ar") || changes("en") || draft.ground !== published.ground;
  return {
    published,
    draft,
    isDirty,
    status: isDirty ? "draft" : done ? "done" : "clean",
  };
};

/** `titles` are the service's real titles, already clean of stega. */
export function createPageState(
  titles: Readonly<Record<Locale, string>>,
): PageState {
  const real: PageVersion = { headline: titles, ground: 0 };
  const first = snapshotOf(real, real);
  const listeners = new Set<() => void>();
  let snapshot = first;
  // The headlines last settled by `publish`. The stage publishes on every key,
  // so an emptied field goes back to these and not to its last single letter.
  let settled = titles;

  const show = (next: PageSnapshot) => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };
  const withHeadline = (
    version: PageVersion,
    locale: Locale,
    text: string,
  ): PageVersion => ({
    ...version,
    headline: { ...version.headline, [locale]: text },
  });

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => first,
    draftHeadline: (locale, text) =>
      show(
        snapshotOf(
          snapshot.published,
          withHeadline(snapshot.draft, locale, fit(text)),
        ),
      ),
    draftGround: (ground) =>
      show(snapshotOf(snapshot.published, { ...snapshot.draft, ground })),
    publish: () => {
      const headline = (locale: Locale) =>
        snapshot.draft.headline[locale].trim() ||
        snapshot.published.headline[locale];
      settled = { ar: headline("ar"), en: headline("en") };
      const page: PageVersion = {
        headline: settled,
        ground: snapshot.draft.ground,
      };
      show(snapshotOf(page, page, true));
    },
    setHeadline: (locale, text) => {
      const headline = fit(text).trim() || settled[locale];
      show(
        snapshotOf(
          withHeadline(snapshot.published, locale, headline),
          withHeadline(snapshot.draft, locale, headline),
        ),
      );
    },
    setGround: (ground) =>
      show(
        snapshotOf(
          { ...snapshot.published, ground },
          { ...snapshot.draft, ground },
        ),
      ),
    reset: () => {
      settled = titles;
      show(first);
    },
  };
}
