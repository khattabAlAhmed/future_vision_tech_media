import {
  NumberBlock,
  type NumberTone,
} from "@/components/brand/frames/number-block";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n/editions";
import { formatNumber } from "@/lib/i18n/format";

export interface StatProps {
  value: number;
  label: string;
  locale: Locale;
  /** "More than": `12+` in English, `+12` in Arabic, as the proof line says. */
  plus?: boolean;
  /** Which glass block stands behind it. */
  tone?: NumberTone;
  className?: string;
}

/** One number and its label, inside a StatRow's <dl>. */
export function Stat({
  value,
  label,
  locale,
  plus = false,
  tone,
  className,
}: StatProps) {
  const number = formatNumber(locale, value);
  const shown = plus ? (locale === "ar" ? `+${number}` : `${number}+`) : number;

  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 border-t border-line-subtle pt-5",
        className,
      )}
    >
      <dt className="text-small text-ink-muted">{label}</dt>
      <dd className="relative isolate mt-[0.3em] w-fit font-display text-display-2 text-ink">
        <NumberBlock tone={tone} />
        <bdi dir="ltr">{shown}</bdi>
      </dd>
    </div>
  );
}
