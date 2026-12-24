import { StateArt } from "@/components/brand/states/state-art";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { textLinkStyles } from "@/components/ui/text-link";
import {
  bilingualNotFoundHeading,
  bilingualNotFoundLinks,
} from "@/lib/i18n/bilingual-not-found";

// The not found page when no edition is known (an unknown first segment).
// Plain links: a 404 needs no prefetch, and both targets are another document.
export function BilingualNotFound() {
  return (
    <main id="main" tabIndex={-1} className="focus:outline-none">
      <Section className="art-pattern art-pattern-glass flex min-h-dvh items-center">
        <Container className="grid items-center gap-12 lg:grid-cols-12 lg:gap-x-fit-lg-12">
          <div className="flex min-w-0 flex-col gap-10 lg:col-span-6">
            <Heading level={1} size="display-2">
              {bilingualNotFoundHeading.ar}
              <span
                className="mt-3 block w-fit font-display text-heading-2 text-ink-muted"
                lang="en"
                dir="ltr"
              >
                {bilingualNotFoundHeading.en}
              </span>
            </Heading>
            <p className="flex flex-wrap gap-x-8 gap-y-3 text-body-lg">
              {bilingualNotFoundLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  hrefLang={link.hrefLang}
                  lang={link.lang}
                  className={textLinkStyles()}
                >
                  {link.label}
                </a>
              ))}
            </p>
          </div>
          <StateArt
            state="not-found"
            sizes="(min-width: 64rem) 40rem, 100vw"
            className="w-full max-w-[40rem] lg:col-span-6"
          />
        </Container>
      </Section>
    </main>
  );
}
