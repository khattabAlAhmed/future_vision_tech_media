import { getDictionary } from "@/lib/i18n/dictionary";

/**
 * First focusable element on every page; jumps to <main id="main">. Regular
 * weight on purpose: semibold Arabic with spaces pulls one more font file
 * into the first view (AC-16).
 */
export async function SkipLink() {
  const { ui } = await getDictionary();
  return (
    <a
      href="#main"
      className="sr-only bg-accent px-5 py-3 text-small text-on-accent focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50"
    >
      {ui.skipToContent}
    </a>
  );
}
