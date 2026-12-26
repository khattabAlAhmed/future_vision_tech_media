// For the tests of every main page: what is wrong with a page's outline, read
// from the server's HTML (spec 0023, AC-4 and AC-7).

const all = (html: string, pattern: RegExp) =>
  [...html.matchAll(pattern)].map((match) => match[1] ?? "");

/** Every id on the page, in order. */
export const idsIn = (html: string) => all(html, /\sid="([^"]+)"/g);

/** Every id that one part names or links to in another. */
const namedIn = (html: string) =>
  all(
    html,
    /\s(?:aria-labelledby|aria-describedby|aria-controls|for)="([^"]+)"/g,
  )
    .flatMap((ids) => ids.split(" "))
    .concat(all(html, /href="#([^"]+)"/g));

/** The faults, in words; none for a sound page. */
export function outlineFaults(html: string): string[] {
  const levels = all(html, /<h([1-6])[\s>]/g).map(Number);
  const ids = idsIn(html);
  const sections = all(html, /<section([^>]*)>/g);
  return [
    ...(levels[0] === 1 ? [] : ["The first heading is not the h1."]),
    ...(levels.filter((level) => level === 1).length === 1
      ? []
      : ["There is not exactly one h1."]),
    ...levels.flatMap((level, i) =>
      level > (levels[i - 1] ?? 0) + 1
        ? [`Heading ${i + 1} skips a level: h${level}.`]
        : [],
    ),
    ...ids
      .filter((id, i) => ids.indexOf(id) !== i)
      .map((id) => `The id ${id} is there twice.`),
    ...namedIn(html)
      .filter((id) => !ids.includes(id))
      .map((id) => `Nothing has the id ${id}.`),
    ...sections
      .filter((attributes) => !/aria-label(ledby)?="[^"]+"/.test(attributes))
      .map((attributes) => `A section has no name:${attributes}`),
    // The route holds the main landmark.
    ...(/<main[\s>]/.test(html) ? ["The page has a main of its own."] : []),
  ];
}
