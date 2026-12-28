import { Answers } from "../shared/answers";
import type { ServicePageProps } from "../types";
import { Day } from "./day";
import { PageShell } from "./gate";
import { How } from "./how";
import { Kinds } from "./kinds";
import { Reel } from "./reel";
import { Road } from "./road";
import { Stage } from "./stage";
import { Steps } from "./steps";
import { videoWords } from "./words";

/** The Video production page (spec 0023.7): the sections, in order. */
export function VideoProductionPage(props: ServicePageProps) {
  const { service, locale } = props;
  const words = videoWords[locale];
  return (
    <PageShell>
      <Stage {...props} words={words.stage} />
      <How locale={locale} words={words.how} />
      <Road locale={locale} words={words.road} />
      <Kinds locale={locale} words={words.kinds} />
      <Reel video={service.reel} locale={locale} title={words.reel} />
      <Day locale={locale} words={words.day} />
      <Answers
        {...props}
        words={words}
        steps={(ground) => (
          <Steps steps={service.process} ground={ground} words={words.steps} />
        )}
        grounds={{ compare: "raised", quote: "coral" }}
        before="base"
      />
    </PageShell>
  );
}
