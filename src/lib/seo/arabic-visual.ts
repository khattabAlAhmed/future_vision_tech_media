// Arabic for `ImageResponse` (spec 0020.4, AC-Y7). Satori joins the letters
// of one word, but it lays words out left to right, measures them unjoined
// (wide gaps) and leaves vowel marks sitting on the letter. So the text is
// shaped here instead: each letter becomes its joined presentation form
// (Unicode Arabic Presentation Forms, which IBM Plex Sans Arabic draws), in
// visual order, and the marks are returned apart so the card can lift them.
// Pure; for short, single line titles only.

// Isolated form of each letter and how many forms it has: isolated, final,
// then initial and medial for the letters that join on both sides.
const letters: Record<string, readonly [code: number, forms: 1 | 2 | 4]> = {
  ء: [0xfe80, 1],
  آ: [0xfe81, 2],
  أ: [0xfe83, 2],
  ؤ: [0xfe85, 2],
  إ: [0xfe87, 2],
  ئ: [0xfe89, 4],
  ا: [0xfe8d, 2],
  ب: [0xfe8f, 4],
  ة: [0xfe93, 2],
  ت: [0xfe95, 4],
  ث: [0xfe99, 4],
  ج: [0xfe9d, 4],
  ح: [0xfea1, 4],
  خ: [0xfea5, 4],
  د: [0xfea9, 2],
  ذ: [0xfeab, 2],
  ر: [0xfead, 2],
  ز: [0xfeaf, 2],
  س: [0xfeb1, 4],
  ش: [0xfeb5, 4],
  ص: [0xfeb9, 4],
  ض: [0xfebd, 4],
  ط: [0xfec1, 4],
  ظ: [0xfec5, 4],
  ع: [0xfec9, 4],
  غ: [0xfecd, 4],
  ف: [0xfed1, 4],
  ق: [0xfed5, 4],
  ك: [0xfed9, 4],
  ل: [0xfedd, 4],
  م: [0xfee1, 4],
  ن: [0xfee5, 4],
  ه: [0xfee9, 4],
  و: [0xfeed, 2],
  ى: [0xfeef, 2],
  ي: [0xfef1, 4],
};

/** Two letters drawn as one: isolated form, then the form joined before. */
const ligatures: Record<string, readonly [isolated: number, final: number]> = {
  لآ: [0xfef5, 0xfef6],
  لأ: [0xfef7, 0xfef8],
  لإ: [0xfef9, 0xfefa],
  لا: [0xfefb, 0xfefc],
  // Plex joins these into one bowl, but only at the end of a word.
  بى: [0xfc09, 0xfc6e],
  بي: [0xfc0a, 0xfc6f],
  تى: [0xfc0f, 0xfc74],
  تي: [0xfc10, 0xfc75],
  نى: [0xfc4f, 0xfc8e],
  ني: [0xfc50, 0xfc8f],
  يى: [0xfc59, 0xfc95],
  يي: [0xfc5a, 0xfc96],
};

const isMark = (char: string) => /[\u064b-\u0652\u0670]/.test(char);
const mirrored: Record<string, string> = {
  "(": ")",
  ")": "(",
  "«": "»",
  "»": "«",
};
// A Latin or digit run keeps its own left to right order.
const latinRun = /[A-Za-z0-9]+(?:[ .&'-]+[A-Za-z0-9]+)*/y;
const nbsp = "\u00a0";
// Satori applies the font's right to left kerning as if it ran left to right,
// which opens gaps inside a word. An empty glyph between letters stops it:
// NUL, the one zero width character these fonts hold (a missing character
// would make satori fetch a font from Google).
const unkern = "\0";

export const isArabic = (text: string): boolean => /[\u0600-\u06ff]/.test(text);

export interface VisualMark {
  mark: string;
  /** Everything drawn to the left of the letter that carries the mark. */
  before: string;
}

export interface VisualText {
  /** The line in visual order, left to right, with no wrapping spaces. */
  text: string;
  marks: VisualMark[];
}

interface Cluster {
  text: string;
  marks: string;
}

function clustersOf(text: string): Cluster[] {
  // Letters first, each with the marks that follow it.
  const items: Cluster[] = [];
  for (let at = 0; at < text.length;) {
    latinRun.lastIndex = at;
    const run = latinRun.exec(text)?.[0];
    const piece = run ?? text.charAt(at);
    const last = items.at(-1);
    if (!run && isMark(piece) && last) last.marks += piece;
    else items.push({ text: piece, marks: "" });
    at += piece.length;
  }

  const forms = (item: Cluster | undefined) =>
    item ? (letters[item.text]?.[1] ?? 0) : 0;
  const shaped: Cluster[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!item) continue;
    const next = items[i + 1];
    const letter = letters[item.text];
    if (!letter) {
      const char = mirrored[item.text] ?? item.text;
      shaped.push({ ...item, text: char === " " ? nbsp : char });
      continue;
    }
    const joinsBefore = forms(items[i - 1]) === 4 && letter[1] > 1;
    const pair = next && !item.marks && ligatures[item.text + next.text];
    // A bowl ligature ends its word; lam with alef may sit anywhere.
    const endsWord = forms(next) === 2 || forms(items[i + 2]) < 2;
    if (next && pair && endsWord) {
      shaped.push({
        text: String.fromCharCode(pair[joinsBefore ? 1 : 0]),
        marks: next.marks,
      });
      i += 1;
      continue;
    }
    const joinsAfter = letter[1] === 4 && forms(next) > 1;
    const form = (joinsBefore ? 1 : 0) + (joinsAfter ? 2 : 0);
    shaped.push({
      text: String.fromCharCode(letter[0] + form),
      marks: item.marks,
    });
  }
  return shaped;
}

/** One line of Arabic (or Latin, unchanged) in the order it is drawn. */
export function visualText(text: string): VisualText {
  if (!isArabic(text)) return { text: text.replaceAll(" ", nbsp), marks: [] };
  let line = "";
  const marks: VisualMark[] = [];
  for (const cluster of clustersOf(text).reverse()) {
    for (const mark of cluster.marks) marks.push({ mark, before: line });
    line += cluster.text + unkern;
  }
  return { text: line, marks };
}
