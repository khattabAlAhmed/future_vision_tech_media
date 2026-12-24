"use client";

import { useParams } from "next/navigation";
import { lazy, Suspense, useEffect, useRef, type ComponentType } from "react";

import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { buttonStyles } from "@/components/ui/button-styles";
import { Container } from "@/components/ui/container";
import { FacetLayer } from "@/components/ui/facet-layer";
import { Section } from "@/components/ui/section";
import { useUiText } from "@/components/ui/ui-provider";
import { isEdition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

// The art downloads only when something breaks, so no healthy page pays for
// it. If that download fails too, the page stands without it. It brings its
// own picture's addresses and never the manifest of all the others.
const ErrorState = lazy<ComponentType>(() =>
  import("@/components/brand/states/error-state")
    .then((module): { default: ComponentType } => ({
      default: module.ErrorState,
    }))
    .catch(() => ({ default: () => null })),
);

/**
 * The edition's error page (spec 0020.4, AC-Y1): what the visitor sees when
 * a page throws while rendering. The header and footer stay (they sit in
 * the layout above), the words come from the dictionary through the layout's
 * UiProvider, and the error itself is never shown: Next.js already reports
 * it to the console and the server log. `retry` fetches the page again.
 */
export default function EditionError({ retry }: { retry: () => void }) {
  const { errorPage: text } = useUiText();
  const { edition } = useParams<{ edition: string }>();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The page under the visitor was replaced: move there, so it is read out.
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <main id="main" tabIndex={-1} className="focus:outline-none">
      <Section className="art-pattern art-pattern-glass flex min-h-[70dvh] items-center">
        <Container className="grid items-center gap-12 lg:grid-cols-12 lg:gap-x-fit-lg-12">
          <div className="flex min-w-0 flex-col gap-8 lg:col-span-6">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-display-2 text-balance wrap-anywhere text-ink focus:outline-none"
            >
              {text.title}
            </h1>
            <p className="max-w-(--container-prose) text-body-lg text-ink-muted">
              {text.body}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => retry()}
                className={buttonStyles({ size: "lg" })}
              >
                <FacetLayer />
                {text.retry}
              </button>
              {isEdition(edition) ? (
                // A full page load: a broken client state must not survive it.
                <a
                  href={editionPath(edition)}
                  className={buttonStyles({
                    variant: "ghost",
                    size: "lg",
                    className: "px-8",
                  })}
                >
                  {text.home}
                </a>
              ) : null}
            </div>
          </div>
          <div className="aspect-4/3 w-full max-w-[40rem] lg:col-span-6">
            <Suspense fallback={null}>
              <ArtTrigger>
                <ErrorState />
              </ArtTrigger>
            </Suspense>
          </div>
        </Container>
      </Section>
    </main>
  );
}
