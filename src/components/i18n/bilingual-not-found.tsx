import {
  bilingualNotFoundHeading,
  bilingualNotFoundLinks,
} from "@/lib/i18n/bilingual-not-found";

// The not found page when no edition is known (an unknown first segment).
// Plain links: a 404 needs no prefetch, and both targets are another document.
export function BilingualNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-4 px-6">
      <h1 className="text-3xl font-bold">
        {bilingualNotFoundHeading.ar}
        <span className="mt-2 block text-2xl" lang="en" dir="ltr">
          {bilingualNotFoundHeading.en}
        </span>
      </h1>
      <p className="flex gap-6 text-xl">
        {bilingualNotFoundLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            hrefLang={link.hrefLang}
            lang={link.lang}
            className="underline"
          >
            {link.label}
          </a>
        ))}
      </p>
    </main>
  );
}
