import { editions } from "@/lib/i18n/editions";

import { Answers } from "../shared/answers";
import type { ServicePageProps } from "../types";
import { Counter } from "./counter";
import { PageShell } from "./gate";
import { Lands } from "./lands";
import { RouteSteps } from "./route-steps";
import { Scale } from "./scale";
import { storeWords } from "./words";

/** The Online stores page (spec 0023.2): the sections, in order. */
export function OnlineStoresPage(props: ServicePageProps) {
  const { service, edition, locale } = props;
  const { market, dir } = editions[edition];
  const words = storeWords[locale];
  return (
    <PageShell>
      <Counter {...props} words={words.counter} />
      <div className="os-how wa-base">
        <ol className="web-wrap">
          {words.how.map((text) => (
            <li key={text}>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
      <Lands market={market} words={words.lands} />
      <Scale comparison={service.comparison} dir={dir} words={words.scale} />
      <Answers
        {...props}
        words={words}
        steps={(ground) => (
          <RouteSteps
            steps={service.process}
            ground={ground}
            words={words.steps}
          />
        )}
        elsewhere={["compare"]}
        grounds={{ receive: "raised", steps: "raised" }}
        before={service.comparison?.rows.length ? "base" : "teal"}
      />
    </PageShell>
  );
}
