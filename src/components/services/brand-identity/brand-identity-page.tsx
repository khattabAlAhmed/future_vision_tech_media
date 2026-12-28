import { Answers } from "../shared/answers";
import type { ServicePageProps } from "../types";
import { Files } from "./files";
import { PageShell } from "./gate";
import { How } from "./how";
import { Letters } from "./letters";
import { Logo } from "./logo";
import { Room } from "./room";
import { Steps } from "./steps";
import { identityWords } from "./words";

/** The Brand identity page (spec 0023.6): the sections, in order. */
export function BrandIdentityPage(props: ServicePageProps) {
  const { service, edition, locale } = props;
  const words = identityWords[locale];
  return (
    <PageShell>
      <Room {...props} words={words.room} />
      <How words={words.how} />
      <Letters words={words.letters} />
      <Logo words={words.logo} edition={edition} locale={locale} />
      <Files words={words.files} locale={locale} />
      <Answers
        {...props}
        words={words.answers}
        steps={(ground) => (
          <Steps
            steps={service.process}
            locale={locale}
            ground={ground}
            words={words.answers.steps}
          />
        )}
        before="base"
        grounds={{ compare: "raised", quote: "coral" }}
      />
    </PageShell>
  );
}
