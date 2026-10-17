import type { Metadata } from "next";
import Link from "next/link";

import "./(site)/globals.css";

export const metadata: Metadata = {
  title: "الصفحة غير موجودة · Page not found",
  robots: { index: false },
};

// Any first segment that is not an edition. No edition is known here, so the
// text is bilingual, Arabic first, with the English part marked.
export default function GlobalNotFound() {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-4 px-6">
          <h1 className="text-3xl font-bold">
            الصفحة غير موجودة
            <span className="mt-2 block text-2xl" lang="en" dir="ltr">
              Page not found
            </span>
          </h1>
          <p className="flex gap-6 text-xl">
            <Link href="/ar" hrefLang="ar" className="underline">
              الرئيسية
            </Link>
            <Link href="/en" hrefLang="en" lang="en" className="underline">
              English home
            </Link>
          </p>
        </main>
      </body>
    </html>
  );
}
