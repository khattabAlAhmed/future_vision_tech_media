import Link from "next/link";

// A plain language picker. It never redirects by location (feature 4 may replace it).
export default function EntryPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-6">
      <h1 className="text-4xl font-bold">
        فيوتشر فيجن | تقنية وإعلام
        <span className="mt-2 block text-2xl" lang="en" dir="ltr">
          Future Vision | Tech &amp; Media
        </span>
      </h1>
      <nav aria-label="اختر اللغة · Choose a language">
        <ul className="flex gap-6 text-xl">
          <li>
            <Link href="/ar" hrefLang="ar" className="underline">
              العربية
            </Link>
          </li>
          <li>
            <Link href="/en" hrefLang="en" lang="en" className="underline">
              English
            </Link>
          </li>
        </ul>
      </nav>
    </main>
  );
}
