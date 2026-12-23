import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { NotFoundArt } from "@/components/brand/states/not-found-art";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { Text } from "@/components/ui/text";
import { textLinkStyles } from "@/components/ui/text-link";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionFor, editions, otherLocale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

// A missing page under a valid edition, in that edition's language. Its links
// go to edition homes: the rendered path (the reserved page) and the browser
// path (the missing one) differ, so a same path link would mismatch. The
// header switches reach the same homes through `checkAlternate`, since this
// page has no alternates. Plain links: a 404 needs no prefetch.
export async function EditionNotFound() {
  const { edition, locale, market } = await getEdition();
  const { notFound } = dictionaryFor(locale);
  const otherLanguage = otherLocale(locale);
  const other = editionFor(otherLanguage, market);

  return (
    <>
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Section className="art-pattern art-pattern-glass flex min-h-[70dvh] items-center">
          <Container className="grid items-center gap-12 lg:grid-cols-12 lg:gap-x-fit-lg-12">
            <div className="flex min-w-0 flex-col gap-8 lg:col-span-6">
              <Heading level={1} size="display-2">
                {notFound.title}
              </Heading>
              <Text
                size="body-lg"
                tone="muted"
                className="max-w-(--container-prose)"
              >
                {notFound.body}
              </Text>
              <p className="flex flex-wrap gap-x-8 gap-y-3">
                <a href={editionPath(edition)} className={textLinkStyles()}>
                  {notFound.home}
                </a>
                <a
                  href={editionPath(other)}
                  lang={otherLanguage}
                  hrefLang={editions[other].hreflang}
                  className={textLinkStyles()}
                >
                  {notFound.otherLanguage}
                </a>
              </p>
            </div>
            <ArtTrigger className="w-full max-w-[40rem] lg:col-span-6">
              <NotFoundArt />
            </ArtTrigger>
          </Container>
        </Section>
      </main>
    </>
  );
}
