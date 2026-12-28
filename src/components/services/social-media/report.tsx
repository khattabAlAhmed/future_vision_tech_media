import type { Locale } from "@/lib/i18n/editions";

import { ReportLive } from "./gate";
import { fill, Iso } from "./parts";
import { firstMonths, measures } from "./plan";
import { markedIn } from "./report-state";
import type { PlanWords, ReportWords } from "./words";

/** The same house at the end of the launch month (AC-H12). */
export function Report({
  locale,
  words,
  plan,
}: {
  locale: Locale;
  words: ReportWords;
  plan: PlanWords;
}) {
  return (
    <ReportLive
      locale={locale}
      words={words}
      plan={plan}
      plain={
        <div className="sm-plain">
          {measures.map((measure) => {
            const { best, lowest } = markedIn(firstMonths.launch, measure);
            const facts = words.facts[measure];
            const lines = [
              [words.labels.best, fill(facts.best, { n: best })],
              [words.labels.lowest, fill(facts.lowest, { n: lowest })],
              [words.labels.change, facts.change],
            ] as const;
            return (
              <div key={measure}>
                <h3>{words.measures[measure]}</h3>
                <p>{words.about[measure]}</p>
                <dl className="sm-facts">
                  {lines.map(([label, text]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>
                        <Iso text={text} locale={locale} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      }
    >
      <h2 id="sm-report" className="web-h2">
        {words.title}
      </h2>
      <p className="sm-lead">{words.text}</p>
    </ReportLive>
  );
}
