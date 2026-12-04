import type { Metadata } from "next";

import { OverviewPage, overviewSeo } from "@/components/overview/overview-page";
import { pageMetadata } from "@/lib/seo/metadata";

// The Built overview (feature 11): every visible built service, in
// dashboard order, in all four editions.
export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await overviewSeo("built"));
}

export default function Page() {
  return <OverviewPage side="built" />;
}
