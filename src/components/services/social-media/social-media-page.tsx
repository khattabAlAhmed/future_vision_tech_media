import { Answers } from "../shared/answers";
import type { ServicePageProps } from "../types";
import { PageShell } from "./gate";
import { How } from "./how";
import { Mail } from "./mail";
import { Post } from "./post";
import { Report } from "./report";
import { Stage } from "./stage";
import { Steps } from "./steps";
import { wordsFor } from "./words";

/** The Social media management page (spec 0023.8): the sections, in order. */
export function SocialMediaPage(props: ServicePageProps) {
  const { service, edition, locale } = props;
  const words = wordsFor(edition);
  return (
    <PageShell>
      <Stage {...props} words={words} />
      <How locale={locale} words={words.how} />
      <Post locale={locale} words={words.post} shop={words.plan.shop} />
      <Mail locale={locale} words={words.mail} />
      <Report locale={locale} words={words.report} plan={words.plan} />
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
