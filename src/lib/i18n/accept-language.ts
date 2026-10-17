// A small Accept-Language matcher for a short list of languages (spec 0003,
// AC-4). Matches on the primary subtag, skips q=0, `*` and malformed entries,
// takes the highest q, and breaks ties by the order of `supported`.
export function matchLocale<T extends string>(
  header: string | null,
  supported: readonly T[],
): T | null {
  if (!header) return null;

  let best: { locale: T; q: number; rank: number } | null = null;
  for (const entry of header.split(",")) {
    const [tag = "", ...params] = entry.trim().split(";");
    const primary = tag.trim().toLowerCase().split("-")[0] ?? "";
    const rank = supported.indexOf(primary as T);
    if (rank === -1) continue;

    let q = 1;
    for (const param of params) {
      const [key, value] = param.trim().split("=");
      if (key?.trim().toLowerCase() !== "q") continue;
      q = /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(value?.trim() ?? "")
        ? Number(value)
        : Number.NaN;
    }
    if (!(q > 0)) continue;

    if (!best || q > best.q || (q === best.q && rank < best.rank)) {
      best = { locale: supported[rank] as T, q, rank };
    }
  }
  return best?.locale ?? null;
}
