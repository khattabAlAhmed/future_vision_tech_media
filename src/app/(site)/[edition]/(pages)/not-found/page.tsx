import type { Metadata } from "next";

import { EditionNotFound } from "@/components/i18n/edition-not-found";
import { getDictionary } from "@/lib/i18n/dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const { notFound } = await getDictionary();
  return { title: notFound.title, robots: { index: false } };
}

// Reserved: the edition 404 page the catch-all route handler serves with
// status 404. Requested directly, the proxy answers 404 (spec 0003/0001).
export default function ReservedNotFound() {
  return <EditionNotFound />;
}
