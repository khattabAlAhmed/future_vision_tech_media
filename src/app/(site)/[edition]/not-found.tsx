import type { Metadata } from "next";

import { EditionNotFound } from "@/components/i18n/edition-not-found";
import { getDictionary } from "@/lib/i18n/dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const { notFound } = await getDictionary();
  return { title: notFound.title, robots: { index: false } };
}

// Only a detail page data miss lands here (features 9, 13). URL level 404s
// are answered before rendering by the proxy and the catch-all route handler
// (spec 0003/0001).
export default function NotFound() {
  return <EditionNotFound />;
}
