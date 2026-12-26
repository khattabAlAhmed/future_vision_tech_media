import { Answers } from "../shared/answers";
import type { ServicePageProps } from "../types";
import { Connections } from "./connections";
import { Dial } from "./dial";
import { Fields } from "./fields";
import { PageShell } from "./gate";
import { How } from "./how";
import { Machine } from "./machine";
import { Roller } from "./roller";
import { systemWords } from "./words";

/** The Custom systems page (spec 0023.5): the sections, in order. */
export function CustomSystemsPage(props: ServicePageProps) {
  const { service, locale } = props;
  const words = systemWords[locale];
  return (
    <PageShell>
      <Machine {...props} words={words.stage} />
      <How words={words.how} />
      <Roller locale={locale} words={words.sheet} />
      <Fields words={words.fields} />
      <Connections words={words.links} />
      <Answers
        {...props}
        words={words}
        steps={(ground) => (
          <Dial steps={service.process} ground={ground} words={words.steps} />
        )}
        grounds={{ compare: "raised" }}
        before="base"
      />
    </PageShell>
  );
}
