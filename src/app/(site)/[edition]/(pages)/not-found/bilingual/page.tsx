import type { Metadata } from "next";

import { BilingualNotFound } from "@/components/i18n/bilingual-not-found";
import { bilingualNotFoundTitle } from "@/lib/i18n/bilingual-not-found";

export const metadata: Metadata = {
  title: bilingualNotFoundTitle,
  robots: { index: false },
};

// Reserved: the bilingual 404 page the proxy serves at /ar/not-found/bilingual
// (the ar root layout gives lang="ar" dir="rtl"). Requested directly, the
// proxy answers 404 (spec 0003/0001).
export default function ReservedBilingualNotFound() {
  return <BilingualNotFound />;
}
