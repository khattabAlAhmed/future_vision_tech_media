import { cn } from "@/lib/cn";
import { dictionaryFor, type ProofNumbers } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";

import { Stat } from "./stat";

export interface StatRowProps {
  /** The shared numbers from site settings, all three or `null`. */
  stats: ProofNumbers | null;
  locale: Locale;
  className?: string;
}

/**
 * The three shared numbers as a list, each over its own glass block: they
 * count both doors' work, so the row holds one of each (spec 0021.1, AC-R9).
 * Renders nothing unless all are set.
 */
export function StatRow({ stats, locale, className }: StatRowProps) {
  if (!stats) return null;
  const { ui } = dictionaryFor(locale);

  return (
    <dl className={cn("grid gap-x-8 gap-y-6 sm:grid-cols-3", className)}>
      <Stat
        value={stats.projects}
        label={ui.stats.projects}
        locale={locale}
        plus
        tone="built"
      />
      <Stat value={stats.years} label={ui.stats.years} locale={locale} />
      <Stat
        value={stats.clients}
        label={ui.stats.clients}
        locale={locale}
        tone="seen"
      />
    </dl>
  );
}
