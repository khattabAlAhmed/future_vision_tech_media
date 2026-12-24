import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { Text } from "@/components/ui/text";
import { TextLink } from "@/components/ui/text-link";
import { getEdition } from "@/lib/i18n/current";
import { getSiteSettings } from "@/sanity/lib/site-settings";

import { artCopy } from "./art-copy";
import { ArtShowcase, parts } from "./art-showcase";

// The brand art preview (spec 0021, AC-11): beside the design system preview
// and hidden the same way. Local dev and Vercel Preview only, never in the
// sitemap or llms.txt. Its own page, so neither preview gets too heavy.

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getEdition();
  return {
    title: artCopy[locale].heading,
    robots: { index: false, follow: false },
  };
}

export default async function ArtPreviewPage() {
  // Outside any Suspense, so a Production build answers a real 404.
  if (process.env.VERCEL_ENV === "production") notFound();

  const { locale } = await getEdition();
  const copy = artCopy[locale];
  // Each lockup is shown in its own language, whatever the edition.
  const [arabic, english] = await Promise.all([
    getSiteSettings("ar", "ye"),
    getSiteSettings("en", "ye"),
  ]);

  return (
    <main id="main" tabIndex={-1} className="focus:outline-none">
      <Section>
        <Container className="flex flex-col gap-8">
          <Heading level={1} size="display-2">
            {copy.heading}
          </Heading>
          <Text
            size="body-lg"
            tone="muted"
            className="max-w-(--container-prose)"
          >
            {copy.intro}
          </Text>
          <nav aria-label={copy.contents} className="mt-4">
            <ul className="flex flex-wrap gap-x-8 gap-y-1">
              {parts.map((part) => (
                <li key={part}>
                  <TextLink
                    href={`#${part}`}
                    className="inline-flex min-h-11 items-center"
                  >
                    {copy.parts[part].title}
                  </TextLink>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </Section>
      <ArtShowcase
        locale={locale}
        brands={{
          ar: arabic?.brandShort?.trim() || null,
          en: english?.brandShort?.trim() || null,
        }}
      />
    </main>
  );
}
