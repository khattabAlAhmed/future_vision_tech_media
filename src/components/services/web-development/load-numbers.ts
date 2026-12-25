import { firstTextSeconds } from "./first-text";
import type { LoadRow } from "./words";

// How this page loaded, from what the browser keeps about it (spec 0023.1,
// AC-W6). Pure: speed-live.tsx hands over the browser's own entries. A number
// that is missing, or that would say something untrue, is null.

/** A file, as the browser timed it. All times are in milliseconds. */
export interface LoadedFile {
  name: string;
  startTime: number;
  responseEnd: number;
  encodedBodySize: number;
  transferSize: number;
}

export interface LoadedPage extends LoadedFile {
  /** 0 until the page has finished loading. */
  loadEventEnd: number;
  /** Set when the browser prepared the page before the visitor asked. */
  activationStart?: number;
}

export interface LoadEntries {
  page: LoadedPage | undefined;
  files: readonly LoadedFile[];
  firstPaint: number | undefined;
  largest: number | undefined;
  /** When the tab first went to the background, if it did. */
  hiddenAt: number | undefined;
  /** The path of the page on show. */
  path: string;
}

/** A bar of the chart. `from` and `to` are percent of its width. */
export interface LoadBar {
  row: LoadRow;
  from: number;
  to: number;
}

export interface LoadTick {
  at: number;
  seconds: number;
  /** Left out on a phone, where the marks would touch. */
  isExtra: boolean;
}

export interface LoadNumbers {
  /** Ready to show, in seconds. */
  firstText: string | null;
  largest: string | null;
  kilobytes: number | null;
  /** The numbers are those of the page that was opened first. */
  isOtherPage: boolean;
  bars: readonly LoadBar[];
  ticks: readonly LoadTick[];
  /** Where the good limit for the largest part stands. */
  goodAt: number;
}

const loadRows = ["page", "style", "font", "code", "image"] as const;
/** Google's limit for a good largest paint. */
const good = 2500;
/** The end of the scale stands here, so the last row has room for its name. */
const fullWidth = 78;

const kinds: readonly [LoadRow, RegExp][] = [
  ["font", /\.woff2?$/],
  ["image", /\.(?:webp|png|jpe?g|avif|svg)$|\/_next\/image$/],
  ["style", /\.css$/],
  ["code", /\.js$/],
];

/** What a file is, from the end of its path and never from its query. */
function rowOf(name: string): LoadRow | null {
  const [path = ""] = name.split(/[?#]/);
  return kinds.find(([, ending]) => ending.test(path))?.[0] ?? null;
}

const sizeOf = ({ encodedBodySize, transferSize }: LoadedFile) =>
  encodedBodySize || transferSize || 0;

export function loadNumbers(entries: LoadEntries): LoadNumbers {
  const { page, firstPaint, largest, hiddenAt = Infinity, path } = entries;
  const start = page?.activationStart ?? 0;
  const seconds = (time: number | undefined) =>
    time === undefined
      ? null
      : firstTextSeconds({
          paintedAt: time,
          activatedAt: start,
          wasHidden: hiddenAt < time,
        });

  // Only what the page itself needed: later files come from what the visitor
  // did, such as the pictures of the turn.
  const isLoaded = page !== undefined && page.loadEventEnd > 0;
  const files = entries.files.filter(
    ({ startTime }) => !isLoaded || startTime < page.loadEventEnd,
  );
  const bytes = [...(page ? [page] : []), ...files].reduce(
    (sum, file) => sum + sizeOf(file),
    0,
  );

  const spans = loadRows.flatMap((row) => {
    const own =
      row === "page"
        ? page
          ? [page]
          : []
        : files.filter(({ name }) => rowOf(name) === row);
    if (own.length === 0) return [];
    const after = (time: number) => Math.max(0, time - start);
    const from = Math.min(...own.map((file) => after(file.startTime)));
    const to = Math.max(...own.map((file) => after(file.responseEnd)));
    // A file from the cache takes no time at all, and still gets its line.
    return [{ row, from, to: Math.max(to, from + 12) }];
  });
  const end = Math.max(3000, ...spans.map(({ to }) => to * 1.3));
  const place = (time: number) => Number(((time / end) * fullWidth).toFixed(2));
  const step = end > 8000 ? 2000 : 500;
  const ticks = Array.from(
    { length: Math.floor(end / step) + 1 },
    (_, index) => index * step,
  )
    // The good limit has its own mark, and its words take the next one's room.
    .filter((time) => time !== good && time !== 3000)
    .map((time) => ({
      at: place(time),
      seconds: time / 1000,
      isExtra: time % (step * 2) !== 0 || (time > 2000 && time < 3200),
    }));

  return {
    firstText: seconds(firstPaint),
    largest: seconds(largest),
    kilobytes: isLoaded && bytes > 1024 ? Math.round(bytes / 1024) : null,
    isOtherPage: page !== undefined && new URL(page.name).pathname !== path,
    bars: spans.map(({ row, from, to }) => ({
      row,
      from: place(from),
      to: place(to),
    })),
    ticks,
    goodAt: place(good),
  };
}
