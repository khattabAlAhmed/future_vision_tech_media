// The one YouTube URL reader (spec 0007, AC-7), shared by the Studio rule
// and the player, so a link the Studio accepts always plays on the site.

const idPattern = /^[A-Za-z0-9_-]{11}$/;
const youtubeHosts = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
]);

function validId(id: string | null | undefined): string | null {
  return id && idPattern.test(id) ? id : null;
}

/**
 * The 11 character video id from a `youtube.com/watch?v=`, `youtube.com/embed/`
 * or `youtu.be/` https link, or null for anything else (Shorts, live,
 * playlist only links). Extra parameters such as `t` and `list` are ignored.
 */
export function parseYouTubeId(url: unknown): string | null {
  if (typeof url !== "string") return null;
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;

  const segments = parsed.pathname.split("/").filter(Boolean);
  if (parsed.hostname === "youtu.be") {
    return segments.length === 1 ? validId(segments[0]) : null;
  }
  if (!youtubeHosts.has(parsed.hostname)) return null;
  if (segments.length === 1 && segments[0] === "watch") {
    return validId(parsed.searchParams.get("v"));
  }
  if (segments.length === 2 && segments[0] === "embed") {
    return validId(segments[1]);
  }
  return null;
}

/** The public watch page, for the no JavaScript and failure links. */
export function youTubeWatchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}
