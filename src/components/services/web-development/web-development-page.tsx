import { editions } from "@/lib/i18n/editions";

import { Answers } from "../shared/answers";
import type { ServicePageProps } from "../types";
import { Editor } from "./editor";
import { PageShell } from "./gate";
import { hasKinds, Kinds } from "./kinds";
import { samples } from "./sample";
import { Speed } from "./speed";
import { Stage } from "./stage";
import { Steps } from "./steps";
import { Why } from "./why";
import { webWords } from "./words";

/** The Web development page (spec 0023.1): the sections, in order. */
export function WebDevelopmentPage(props: ServicePageProps) {
  const { service, edition, locale } = props;
  const { title } = service;
  const words = webWords[locale];
  return (
    <PageShell
      titles={service.bothLanguages?.title ?? { ar: title, en: title }}
    >
      <Stage {...props} words={words.stage} />
      <Editor
        service={service}
        locale={locale}
        words={words.editor}
        quote={{ ar: webWords.ar.stage.quote, en: webWords.en.stage.quote }}
      />
      <Speed words={words.speed} />
      <Why
        locale={locale}
        words={words.why}
        samples={samples[editions[edition].market]}
      />
      <Kinds
        kinds={service.kinds}
        dir={editions[edition].dir}
        words={words.kinds}
      />
      <Answers
        {...props}
        words={words}
        steps={(ground) => (
          <Steps steps={service.process} ground={ground} words={words.steps} />
        )}
        before={hasKinds(service.kinds) ? "raised" : "base"}
      />
    </PageShell>
  );
}
