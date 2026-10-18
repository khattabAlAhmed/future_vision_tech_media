import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionFor, editions, otherLocale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { LanguageSwitch } from "./language-switch";
import { MarketSwitch } from "./market-switch";

// A missing page under a valid edition, in that edition's language. The
// switches go to edition homes: the rendered path (the reserved page) and the
// browser path (the missing one) differ, so a same path link would mismatch.
export async function EditionNotFound() {
  const { edition, locale, market } = await getEdition();
  const { notFound } = dictionaryFor(locale);
  const otherLanguage = otherLocale(locale);
  const other = editionFor(otherLanguage, market);

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-4 px-6">
      <div className="flex flex-wrap items-center gap-6">
        <LanguageSwitch className="underline" toHome />
        <MarketSwitch toHome />
      </div>
      <h1 className="text-3xl font-bold">{notFound.title}</h1>
      <p>{notFound.body}</p>
      <p className="flex gap-6">
        <a href={editionPath(edition)} className="underline">
          {notFound.home}
        </a>
        <a
          href={editionPath(other)}
          lang={otherLanguage}
          hrefLang={editions[other].hreflang}
          className="underline"
        >
          {notFound.otherLanguage}
        </a>
      </p>
    </main>
  );
}
