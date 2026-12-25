import type { Locale } from "@/lib/i18n/editions";

import { BenchLive } from "./gate";
import type { Sample } from "./sample";
import { SamplePicture, SampleSite } from "./sample-site";
import type { BenchWords } from "./words";

/**
 * The bench with the sample site (AC-W7, AC-W8). The site is written here in
 * both languages: the page's own is in the HTML, the other travels once and
 * waits for its button.
 */
export function Bench({
  locale,
  words,
  samples,
}: {
  locale: Locale;
  words: BenchWords;
  samples: Readonly<Record<Locale, Sample>>;
}) {
  return (
    <BenchLive
      locale={locale}
      words={words}
      sites={{
        ar: <SampleSite site={samples.ar.site} />,
        en: <SampleSite site={samples.en.site} />,
      }}
      pictures={{
        day: <SamplePicture theme="day" />,
        night: <SamplePicture theme="night" />,
        ramadan: <SamplePicture theme="ramadan" />,
      }}
    />
  );
}
