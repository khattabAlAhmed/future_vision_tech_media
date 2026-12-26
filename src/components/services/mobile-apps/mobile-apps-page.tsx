import { Answers } from "../shared/answers";
import type { ServicePageProps } from "../types";
import { PageShell } from "./gate";
import { How } from "./how";
import { Route } from "./route";
import { Stage } from "./stage";
import { Steps } from "./steps";
import { Systems } from "./systems";
import { appsWords } from "./words";

/** The Mobile apps page (spec 0023.3): the sections, in order. */
export function MobileAppsPage(props: ServicePageProps) {
  const { service, locale } = props;
  const words = appsWords[locale];
  return (
    <PageShell>
      <Stage {...props} words={words.stage} />
      <How words={words.how} />
      <Systems locale={locale} words={words.systems} app={words.stage.app} />
      <Route words={words.route} />
      <Answers
        {...props}
        words={words.answers}
        steps={(ground) => (
          <Steps
            steps={service.process}
            ground={ground}
            words={words.answers.steps}
          />
        )}
        before="base"
        grounds={{ compare: "raised" }}
      />
    </PageShell>
  );
}
