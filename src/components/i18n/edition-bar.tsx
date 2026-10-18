import { Suspense } from "react";

import { Container } from "@/components/ui/container";
import { textLinkStyles } from "@/components/ui/text-link";
import { Wordmark } from "@/components/ui/wordmark";

import { LanguageSwitch } from "./language-switch";
import { MarketSwitch } from "./market-switch";

// The scaffold pages' top bar: the wordmark and both switches. The real
// header and navigation are feature 10.
export function EditionBar({ toHome = false }: { toHome?: boolean }) {
  return (
    <header className="border-b border-line-subtle">
      <Container className="flex min-h-18 flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4">
        <Suspense fallback={null}>
          <Wordmark />
        </Suspense>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <MarketSwitch toHome={toHome} />
          <LanguageSwitch
            toHome={toHome}
            className={textLinkStyles({ size: "small" })}
          />
        </div>
      </Container>
    </header>
  );
}
