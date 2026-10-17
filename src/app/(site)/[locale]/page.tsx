import { locale as getLocale } from "next/root-params";
import { Suspense } from "react";

const copy = {
  ar: {
    name: "فيوتشر فيجن | تقنية وإعلام",
    line: "نصنع ما يُبنى… وما يُرى",
  },
  en: {
    name: "Future Vision | Tech & Media",
    line: "Built to work. Made to be seen.",
  },
} as const;

async function Placeholder() {
  const locale = await getLocale();
  const text = locale === "ar" ? copy.ar : copy.en;

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-4 px-6">
      <h1 className="text-4xl font-bold">{text.name}</h1>
      <p className="text-xl">{text.line}</p>
    </main>
  );
}

// Scaffold placeholder. The home page is feature 16.
export default function Page() {
  return (
    <Suspense>
      <Placeholder />
    </Suspense>
  );
}
